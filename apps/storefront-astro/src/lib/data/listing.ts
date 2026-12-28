import {
  createLockedCategorySearchClient,
  PRODUCT_INDEX_NAME,
  priceAttribute,
  searchClient,
} from "@lib/search-client"
import { canonicalizeSearchQuery } from "@lib/util/normalize-search-query"
import type { StoreSearchHit } from "@lib/util/store-search-hit"

export const LISTING_PAGE_SIZE = 24

export type ListingSort = "relevance" | "latest" | "price_asc" | "price_desc" | "name_asc" | "name_desc"

export const LISTING_SORTS: ListingSort[] = [
  "relevance",
  "latest",
  "price_asc",
  "price_desc",
  "name_asc",
  "name_desc",
]

export type ListingParams = {
  query?: string
  brand?: string
  category?: string
  /** Category name the page is fixed to (category hubs). */
  lockedCategory?: string
  sort?: ListingSort
  page?: number
  currencyCode: string
}

export type FacetValue = { value: string; count: number }

export type ListingResult = {
  hits: StoreSearchHit[]
  total: number
  page: number
  totalPages: number
  facets: { brand: FacetValue[]; category: FacetValue[] }
  /** Search backend failed: show a retry state, not an empty grid. */
  failed: boolean
}

function indexForSort(sort: ListingSort | undefined, currencyCode: string) {
  const minPrice = priceAttribute("min_price", currencyCode)
  switch (sort) {
    case "latest":
      return `${PRODUCT_INDEX_NAME}/sort/created_at:desc`
    case "price_asc":
      return `${PRODUCT_INDEX_NAME}/sort/${minPrice}:asc`
    case "price_desc":
      return `${PRODUCT_INDEX_NAME}/sort/${minPrice}:desc`
    case "name_asc":
      return `${PRODUCT_INDEX_NAME}/sort/title:asc`
    case "name_desc":
      return `${PRODUCT_INDEX_NAME}/sort/title:desc`
    default:
      return PRODUCT_INDEX_NAME
  }
}

const toFacetList = (raw: unknown): FacetValue[] =>
  raw && typeof raw === "object"
    ? Object.entries(raw as Record<string, number>)
        .map(([value, count]) => ({ value, count: Number(count) || 0 }))
        .filter((f) => f.value && f.count > 0)
        .sort((a, b) => a.value.localeCompare(b.value))
    : []

export function parseSort(value: string | null | undefined): ListingSort | undefined {
  return LISTING_SORTS.includes(value as ListingSort) ? (value as ListingSort) : undefined
}

export function parsePage(value: string | null | undefined): number {
  const n = Number.parseInt(value ?? "", 10)
  return Number.isFinite(n) && n > 1 ? Math.min(n, 500) : 1
}

/** One server-side search for a listing page: hits, total and facet counts. */
export async function searchListing(params: ListingParams): Promise<ListingResult> {
  const page = Math.max(params.page ?? 1, 1)
  const facetFilters: string[] = []
  const category = params.lockedCategory || params.category
  if (category) facetFilters.push(`category:${category}`)
  if (params.brand) facetFilters.push(`brand:${params.brand}`)

  const client = params.lockedCategory
    ? createLockedCategorySearchClient(params.lockedCategory)
    : searchClient

  try {
    const { results } = await client.search([
      {
        indexName: indexForSort(params.sort, params.currencyCode),
        params: {
          query: canonicalizeSearchQuery(params.query ?? ""),
          hitsPerPage: LISTING_PAGE_SIZE,
          page: page - 1,
          facets: ["brand", "category"],
          // The engine returns 10 values per facet unless told otherwise;
          // the shop has over 30 brands.
          maxValuesPerFacet: 100,
          ...(facetFilters.length ? { facetFilters } : {}),
        },
      },
    ])
    // Hits carry the indexed product document fields at the top level.
    const first = (results?.[0] ?? {}) as unknown as {
      hits?: StoreSearchHit[]
      nbHits?: number
      facets?: Record<string, unknown>
    }
    const total = typeof first.nbHits === "number" ? first.nbHits : 0
    return {
      hits: first.hits ?? [],
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / LISTING_PAGE_SIZE)),
      facets: {
        brand: toFacetList(first.facets?.brand),
        category: toFacetList(first.facets?.category),
      },
      failed: false,
    }
  } catch {
    return {
      hits: [],
      total: 0,
      page,
      totalPages: 1,
      facets: { brand: [], category: [] },
      failed: true,
    }
  }
}
