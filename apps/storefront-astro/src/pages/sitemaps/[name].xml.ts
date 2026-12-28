import { listBrands } from "@lib/data/brands"
import {
  listSitemapCategories,
  listSitemapCollections,
  listSitemapProducts,
  SITEMAP_PRODUCT_CHUNK,
} from "@lib/data/sitemap-catalog"
import { siteLocales, type SiteLocale } from "@lib/router/locale"
import { storeSettings } from "@lib/store-config"
import { brandHref } from "@lib/seo/brand"
import { urlsetXml, XML_HEADERS, type SitemapUrl } from "@lib/seo/sitemap-xml"
import { cached } from "@lib/server/data-cache"
import { isUrduReviewed } from "@lib/util/translation-status"
import type { APIRoute } from "astro"

const STATIC = ["/", "/store", "/brands", "/contact"]
/** Texts from Store Front Assets: listed in Urdu only when a translation is saved. */
const TEXT_PAGES = ["about", "shipping", "returns", "terms", "privacy"] as const

const EN = ["en"] satisfies SiteLocale[]

async function pagesSitemap(): Promise<SitemapUrl[]> {
  const [categories, collections, brands] = await Promise.all([
    listSitemapCategories().catch(() => []),
    listSitemapCollections().catch(() => []),
    listBrands().catch(() => []),
  ])
  const { pages, urdu } = storeSettings()
  return [
    ...STATIC.map((path) => ({ path, locales: siteLocales() })),
    ...TEXT_PAGES.filter((page) => pages[`${page}_md`]).map((page) => ({
      path: `/${page}`,
      locales: urdu[`${page}_md`] ? siteLocales() : EN,
    })),
    ...brands.map((brand) => ({ path: brandHref(brand.name), locales: siteLocales() })),
    ...categories
      .filter((c) => c.handle)
      .map((c) => ({ path: `/categories/${c.handle}`, locales: siteLocales(), lastmod: c.updated_at })),
    ...collections
      .filter((c) => c.handle)
      .map((c) => ({ path: `/collections/${c.handle}`, locales: siteLocales(), lastmod: c.updated_at })),
  ]
}

async function productsSitemap(chunk: number): Promise<SitemapUrl[]> {
  const { items } = await listSitemapProducts((chunk - 1) * SITEMAP_PRODUCT_CHUNK, SITEMAP_PRODUCT_CHUNK)
  return items
    .filter((p) => p.handle)
    .map((p) => ({
      path: `/products/${p.handle}`,
      locales: isUrduReviewed(p) ? siteLocales() : EN,
      lastmod: p.updated_at,
      images: p.thumbnail ? [p.thumbnail] : [],
    }))
}

export const GET: APIRoute = async ({ params, cache }) => {
  const name = params.name ?? ""
  const productMatch = /^products-(\d{1,3})$/.exec(name)
  if (name !== "pages" && !productMatch) {
    return new Response("Not found", { status: 404 })
  }
  try {
    const entries =
      name === "pages"
        ? await cached("sitemap:pages", { ttl: 3600, tags: ["products", "categories", "collections", "store-config"] }, pagesSitemap)
        : await cached(`sitemap:${name}`, { ttl: 3600, tags: ["products"] }, () =>
            productsSitemap(Number(productMatch![1]))
          )
    if (!entries.length && name !== "pages") return new Response("Not found", { status: 404 })
    cache?.set({ maxAge: 3600, swr: 86400, tags: ["products", "sitemap"] })
    return new Response(urlsetXml(entries), { headers: XML_HEADERS })
  } catch {
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: { "retry-after": "60", "cache-control": "no-store" },
    })
  }
}
