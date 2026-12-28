import type { SiteLocale } from "@lib/router/locale"
import { LOCALE_BCP47 } from "@lib/router/locale"

import { pageUrl } from "./page-meta"

export type SitemapUrl = {
  /** Path without country/locale prefix. */
  path: string
  /** Languages with an indexable version (each gets its own <url>). */
  locales: SiteLocale[]
  lastmod?: string | Date | null
  images?: string[]
}

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const isoDate = (value?: string | Date | null) => {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

/** One <url> per language version, each listing all versions as hreflang alternates. */
export function urlsetXml(entries: SitemapUrl[]) {
  const body = entries
    .flatMap((entry) =>
      entry.locales.map((locale) => {
        const alternates =
          entry.locales.length > 1
            ? [
                ...entry.locales.map(
                  (l) => `<xhtml:link rel="alternate" hreflang="${LOCALE_BCP47[l]}" href="${esc(pageUrl(entry.path, l))}"/>`
                ),
                `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(pageUrl(entry.path, "en"))}"/>`,
              ].join("")
            : ""
        const lastmod = isoDate(entry.lastmod)
        const images = (entry.images ?? [])
          .filter(Boolean)
          .slice(0, 5)
          .map((src) => `<image:image><image:loc>${esc(src)}</image:loc></image:image>`)
          .join("")
        return `<url><loc>${esc(pageUrl(entry.path, locale))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}${alternates}${images}</url>`
      })
    )
    .join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body}
</urlset>`
}

export function sitemapIndexXml(items: { loc: string; lastmod?: string | Date | null }[]) {
  const body = items
    .map((item) => {
      const lastmod = isoDate(item.lastmod)
      return `<sitemap><loc>${esc(item.loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</sitemap>`
    })
    .join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>`
}

export const XML_HEADERS = {
  "content-type": "application/xml; charset=utf-8",
  "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
}
