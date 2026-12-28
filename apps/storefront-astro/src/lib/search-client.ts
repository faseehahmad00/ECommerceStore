import {
  createInstantSearchAdapter,
  type MedusaSdkLike,
  type SearchQuery,
} from "@medusajs/instantsearch-adapter"

import { sdk } from "@lib/config"
import {
  canonicalizeSearchQuery,
  getSynonymFallbackQueries,
} from "@lib/util/normalize-search-query"

export const PRODUCT_INDEX_NAME = "product"

export type PriceField =
  | "min_price"
  | "max_price"
  | "original_price"
  | "on_sale"

/** Price field of the search index: one set per currency the backend indexes. */
export const priceAttribute = (field: PriceField, currencyCode: string) =>
  `${field}_${currencyCode.toLowerCase()}`

function mergeCategoryFilter(
  filters: Record<string, unknown> | undefined,
  lockedCategory: string
) {
  const categoryFilter = { category: { $eq: lockedCategory } }
  if (!filters || !Object.keys(filters).length) {
    return categoryFilter
  }

  // Free-text search travels as `filters.q`, but it is not an index field.
  // Medusa only lifts top-level `q` before validating filters — keep it out
  // of `$and` or category pages error with Unknown field "q".
  const { q, ...rest } = filters
  const qValue =
    typeof q === "string" && q.trim() ? q.trim() : undefined

  let merged: Record<string, unknown>
  if (!Object.keys(rest).length) {
    merged = categoryFilter
  } else if ("$and" in rest && Array.isArray(rest.$and)) {
    merged = { $and: [...(rest.$and as unknown[]), categoryFilter] }
  } else {
    merged = { $and: [rest, categoryFilter] }
  }

  if (qValue) {
    return { ...merged, q: qValue }
  }
  return merged
}

type SearchQueryShape = {
  filters?: Record<string, unknown>
  pagination?: {
    skip?: number
    take?: number
    order?: Record<string, string>
    cursor?: string
  }
}

/**
 * Browse (no typed query): sort_group first, then title.
 * Typed search: keep text relevance first; sort_group / title only break ties.
 * Explicit InstantSearch sorts (Price, Name, Latest) leave pagination.order set.
 */
function applyDefaultProductOrder(query: SearchQueryShape) {
  const existing = query.pagination?.order
  if (existing && Object.keys(existing).length > 0) {
    return
  }
  const q =
    typeof query.filters?.q === "string" ? query.filters.q.trim() : ""
  query.pagination = {
    ...(query.pagination || {}),
    order: q
      ? { _score: "DESC", sort_group: "ASC", title: "ASC" }
      : { sort_group: "ASC", title: "ASC" },
  }
}

const adapterOptions = {
  sdk: sdk as unknown as MedusaSdkLike,
  path: "/store/search",
  additionalSearchParameters: {
    search_options: {
      match_strategy: "last" as const,
    },
  },
  transformQuery(query: SearchQuery) {
    // The adapter's filter and order types are narrower than what these
    // helpers read and write; they only touch filters and pagination.
    const shape = query as unknown as SearchQueryShape
    canonicalizeFiltersQuery(shape.filters)
    applyDefaultProductOrder(shape)
    return query
  },
}

type SearchRequest = {
  indexName: string
  params?: {
    query?: string
    hitsPerPage?: number
    page?: number
    facetFilters?: string | string[]
    [key: string]: unknown
  }
}

type SearchResult = {
  hits?: ReadonlyArray<unknown>
  nbHits?: number
}

function resultHitCount(result: SearchResult | undefined) {
  if (!result) {
    return 0
  }
  if (typeof result.nbHits === "number") {
    return result.nbHits
  }
  return result.hits?.length ?? 0
}

/**
 * Wrap InstantSearch client so zero-hit queries retry with synonym aliases
 * (plain queries only — never Lucene OR for Postgres plainto_tsquery).
 */
function withSynonymFallback<T extends { search: (requests: SearchRequest[]) => Promise<{ results: SearchResult[] }> }>(
  client: T
): T {
  const originalSearch = client.search.bind(client)

  return {
    ...client,
    async search(requests: SearchRequest[]) {
      const response = await originalSearch(requests)
      const results = [...(response.results || [])]

      const retries: { index: number; alias: string }[] = []
      requests.forEach((request, index) => {
        const typed = canonicalizeSearchQuery(
          String(request.params?.query ?? "")
        )
        if (!typed || resultHitCount(results[index]) > 0) {
          return
        }
        // Cap aliases so we don't fan out too many store/search calls.
        // Prefer letter-number variants (A12 / A-12) first in the helper.
        for (const alias of getSynonymFallbackQueries(typed).slice(0, 5)) {
          retries.push({ index, alias })
        }
      })

      if (!retries.length) {
        return { results }
      }

      const retryRequests = retries.map(({ index, alias }) => ({
        ...requests[index],
        params: {
          ...requests[index].params,
          query: alias,
        },
      }))

      const retryResponse = await originalSearch(retryRequests)

      // Prefer the first alias that returned hits (primary spelling) so
      // InstantSearch pagination matches that engine result's nbHits.
      const filled = new Set<number>()
      retries.forEach((item, retryIndex) => {
        if (filled.has(item.index)) {
          return
        }
        const retryResult = retryResponse.results?.[retryIndex]
        if (!retryResult?.hits?.length) {
          return
        }
        results[item.index] = retryResult
        filled.add(item.index)
      })

      return { results }
    },
  }
}

/**
 * Shared by the navbar search drawer and the store listing. An empty query
 * searches rather than short-circuiting, which is what the listing needs to
 * show every product before anything is refined.
 */
const { searchClient: baseSearchClient } =
  createInstantSearchAdapter(adapterOptions)

export const searchClient = withSynonymFallback(baseSearchClient)

/**
 * Listing client that always applies a locked category as a Medusa filter
 * (Algolia `filters` strings are not translated by the adapter).
 */
export function createLockedCategorySearchClient(lockedCategory: string) {
  const { searchClient: locked } = createInstantSearchAdapter({
    ...adapterOptions,
    additionalSearchParameters: {
      ...adapterOptions.additionalSearchParameters,
      filters: {
        category: { $eq: lockedCategory },
      },
    },
    transformQuery(query: SearchQuery) {
      const shape = query as unknown as SearchQueryShape
      canonicalizeFiltersQuery(shape.filters)
      shape.filters = mergeCategoryFilter(shape.filters, lockedCategory)
      applyDefaultProductOrder(shape)
      return query
    },
  })
  return withSynonymFallback(locked)
}

function canonicalizeFiltersQuery(filters: Record<string, unknown> | undefined) {
  if (!filters) {
    return
  }
  if (typeof filters.q === "string" && filters.q.trim()) {
    filters.q = canonicalizeSearchQuery(filters.q)
  }
  if (Array.isArray(filters.$and)) {
    for (const part of filters.$and) {
      if (part && typeof part === "object") {
        const branch = part as Record<string, unknown>
        // Lift any nested free-text `q` to the top level before validation.
        if (typeof branch.q === "string" && branch.q.trim()) {
          const lifted = canonicalizeSearchQuery(branch.q)
          delete branch.q
          if (!filters.q) {
            filters.q = lifted
          }
        }
        canonicalizeFiltersQuery(branch)
      }
    }
  }
}
