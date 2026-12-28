
import { sdk } from "@lib/config"
import { getPublicCacheOptions } from "./cookies"

type BrandFacetValue = {
  value?: string | null
  count?: number | null
}

type SearchFacetResponse = {
  results?: Array<{
    facets?: {
      brand?: {
        values?: BrandFacetValue[]
      }
    }
  }>
}

export type StoreBrand = {
  name: string
  count: number
}

/**
 * Live brand facet values from the product search index (count > 0 only).
 */
export async function listBrands(): Promise<StoreBrand[]> {
  return listBrandsOrThrow().catch(() => [])
}

/** Like listBrands, but a backend failure throws so pages can show "try again" instead of a 404. */
export async function listBrandsOrThrow(): Promise<StoreBrand[]> {
  const next = await getPublicCacheOptions("products", "brands")

  try {
    const res = await sdk.client.fetch<SearchFacetResponse>("/store/search", {
      method: "POST",
      body: {
        queries: [
          {
            entity: "product",
            pagination: { take: 0 },
            search_options: {
              facets: [{ field: "brand", type: "value", limit: 50 }],
            },
          },
        ],
      },
      next,
    })

    const values = res.results?.[0]?.facets?.brand?.values ?? []

    return values
      .map((entry) => ({
        name: typeof entry.value === "string" ? entry.value.trim() : "",
        count: typeof entry.count === "number" ? entry.count : 0,
      }))
      .filter((entry) => entry.name && entry.count > 0)
      .sort((a, b) => a.name.localeCompare(b.name))
  } catch (error) {
    throw error
  }
}
