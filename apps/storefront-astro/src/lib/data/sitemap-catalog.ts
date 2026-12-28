import { sdk } from "@lib/config"
import { SITEMAP_PRODUCT_CHUNK } from "@lib/util/sitemap"

export const SITEMAP_API_PAGE_SIZE = 50
export const SITEMAP_FETCH_CONCURRENCY = 8
export { SITEMAP_PRODUCT_CHUNK }

export type SitemapEntry = {
  handle?: string | null
  updated_at?: string | Date | null
  thumbnail?: string | null
  metadata?: Record<string, unknown> | null
}

type Page<T> = { items: T[]; count: number }

async function mapInBatches<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>
): Promise<R[]> {
  const out: R[] = []
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency)
    out.push(...(await Promise.all(batch.map(mapper))))
  }
  return out
}

export async function countPublishedProducts(): Promise<number> {
  const res = await sdk.store.product.list({
    fields: "id",
    limit: 1,
    offset: 0,
  })
  return res.count
}

export async function listSitemapProducts(
  offset: number,
  limit: number
): Promise<Page<SitemapEntry>> {
  const pages = Math.ceil(limit / SITEMAP_API_PAGE_SIZE)
  const offsets = Array.from(
    { length: pages },
    (_, index) => offset + index * SITEMAP_API_PAGE_SIZE
  )

  const fetched = await mapInBatches(
    offsets,
    SITEMAP_FETCH_CONCURRENCY,
    async (pageOffset) => {
      const remaining = offset + limit - pageOffset
      if (remaining <= 0) {
        return { items: [] as SitemapEntry[], count: 0 }
      }
      const res = await sdk.store.product.list({
        fields: "handle,updated_at,thumbnail,metadata",
        limit: Math.min(SITEMAP_API_PAGE_SIZE, remaining),
        offset: pageOffset,
      })
      return { items: res.products, count: res.count }
    }
  )

  const items = fetched.flatMap((page) => page.items).slice(0, limit)
  return { items, count: fetched[0]?.count ?? items.length }
}

export async function listSitemapCategories(): Promise<SitemapEntry[]> {
  const all: SitemapEntry[] = []
  for (let offset = 0; ; ) {
    const res = await sdk.store.category.list({
      fields: "handle,updated_at",
      limit: SITEMAP_API_PAGE_SIZE,
      offset,
    })
    all.push(...res.product_categories)
    offset += res.product_categories.length || SITEMAP_API_PAGE_SIZE
    if (
      !res.product_categories.length ||
      all.length >= res.count ||
      res.product_categories.length < SITEMAP_API_PAGE_SIZE
    ) {
      return all
    }
  }
}

export async function listSitemapCollections(): Promise<SitemapEntry[]> {
  const all: SitemapEntry[] = []
  for (let offset = 0; ; ) {
    const res = await sdk.store.collection.list({
      fields: "handle,updated_at",
      limit: SITEMAP_API_PAGE_SIZE,
      offset,
    })
    all.push(...res.collections)
    offset += res.collections.length || SITEMAP_API_PAGE_SIZE
    if (
      !res.collections.length ||
      all.length >= res.count ||
      res.collections.length < SITEMAP_API_PAGE_SIZE
    ) {
      return all
    }
  }
}

