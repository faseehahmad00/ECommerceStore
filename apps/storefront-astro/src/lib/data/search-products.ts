
import { sdk } from "@lib/config"
import { priceAttribute } from "@lib/search-client"
import { storeConfig } from "@lib/store-config"
import { getPublicCacheOptions } from "./cookies"

export type SearchProductHit = {
  id: string
  title: string | null
  handle: string | null
  thumbnail: string | null
  brand: string | null
  description: string | null
  min_price?: number | null
}

type SearchResponse = {
  results?: Array<{
    hits?: Array<{
      id?: string
      document?: Record<string, unknown>
      title?: string | null
      handle?: string | null
      thumbnail?: string | null
      brand?: string | null
      description?: string | null
    }>
    estimated_total_hits?: number | null
  }>
}

function toHit(
  raw: NonNullable<NonNullable<SearchResponse["results"]>[0]["hits"]>[number]
): SearchProductHit | null {
  const doc = (raw.document || raw) as Record<string, unknown>
  const id =
    (typeof doc.id === "string" && doc.id) ||
    (typeof raw.id === "string" && raw.id) ||
    ""
  if (!id) {
    return null
  }
  const price = doc[priceAttribute("min_price", storeConfig().currency)]
  return {
    id,
    title: typeof doc.title === "string" ? doc.title : null,
    handle: typeof doc.handle === "string" ? doc.handle : null,
    thumbnail: typeof doc.thumbnail === "string" ? doc.thumbnail : null,
    brand: typeof doc.brand === "string" ? doc.brand : null,
    description: typeof doc.description === "string" ? doc.description : null,
    min_price: typeof price === "number" ? price : null,
  }
}

async function runSearch(
  filters: Record<string, unknown>,
  take: number,
  skip = 0
): Promise<{ hits: SearchProductHit[]; total: number }> {
  const next = await getPublicCacheOptions("products", "search")
  try {
    const res = await sdk.client.fetch<SearchResponse>("/store/search", {
      method: "POST",
      body: {
        queries: [
          {
            entity: "product",
            pagination: { take, skip },
            filters,
          },
        ],
      },
      next,
    })
    const result = res.results?.[0]
    const hits = (result?.hits || [])
      .map(toHit)
      .filter((hit): hit is SearchProductHit => Boolean(hit))
    return {
      hits,
      total: result?.estimated_total_hits ?? hits.length,
    }
  } catch {
    return { hits: [], total: 0 }
  }
}

export async function searchProductsByBrand(
  brand: string,
  take = 24,
  skip = 0
) {
  return runSearch({ brand: { $eq: brand } }, take, skip)
}

export async function searchProductsByQuery(
  query: string,
  take = 24,
  skip = 0
) {
  const q = query.trim()
  if (!q) {
    return { hits: [], total: 0 }
  }
  return runSearch({ q }, take, skip)
}
