export const SITEMAP_PRODUCT_CHUNK = 2000

export function sitemapIdCount(productCount: number): number {
  const count = Math.max(0, productCount)
  const productChunks = Math.max(1, Math.ceil(count / SITEMAP_PRODUCT_CHUNK))
  return 1 + productChunks
}
