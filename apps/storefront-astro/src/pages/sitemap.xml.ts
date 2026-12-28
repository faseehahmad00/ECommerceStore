import { countPublishedProducts, SITEMAP_PRODUCT_CHUNK } from "@lib/data/sitemap-catalog"
import { cached } from "@lib/server/data-cache"
import { sitemapIndexXml, XML_HEADERS } from "@lib/seo/sitemap-xml"
import { getBaseURL } from "@lib/util/env"
import type { APIRoute } from "astro"

/** Sitemap index: one file for hub/static pages, then product files of 2,000. */
export const GET: APIRoute = async ({ cache }) => {
  const origin = getBaseURL().replace(/\/$/, "")
  const count = await cached("sitemap:count", { ttl: 3600, tags: ["products"] }, countPublishedProducts).catch(() => 0)
  const chunks = Math.max(1, Math.ceil(count / SITEMAP_PRODUCT_CHUNK))
  cache?.set({ maxAge: 3600, swr: 86400, tags: ["products", "sitemap"] })
  const xml = sitemapIndexXml([
    { loc: `${origin}/sitemaps/pages.xml` },
    ...Array.from({ length: chunks }, (_, i) => ({ loc: `${origin}/sitemaps/products-${i + 1}.xml` })),
  ])
  return new Response(xml, { headers: XML_HEADERS })
}
