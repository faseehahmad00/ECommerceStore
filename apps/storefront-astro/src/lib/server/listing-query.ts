import { parsePage, parseSort, type ListingSort } from "@lib/data/listing"

export type ListingQuery = {
  q?: string
  brand?: string
  category?: string
  sort?: ListingSort
  page: number
}

const clean = (value: string | null) => {
  const trimmed = value?.trim().slice(0, 120)
  return trimmed ? trimmed : undefined
}

/** Reads listing filters from the URL, with the old InstantSearch params as fallbacks. */
export function readListingQuery(url: URL): ListingQuery {
  const p = url.searchParams
  return {
    q: clean(p.get("q") ?? p.get("query") ?? p.get("product[query]")),
    brand: clean(p.get("brand") ?? p.get("product[refinementList][brand][0]")),
    category: clean(p.get("category") ?? p.get("product[refinementList][category][0]")),
    sort: parseSort(p.get("sort")),
    page: parsePage(p.get("page") ?? p.get("product[page]")),
  }
}
