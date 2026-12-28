import { storeName, storeShareImage } from "@lib/store-config"
import { getBaseURL } from "@lib/util/env"
import {
  LOCALE_BCP47,
  localizedPath,
  OG_LOCALE,
  siteLocales,
  type SiteLocale,
} from "@lib/router/locale"

import type { Metadata, OgImage, Robots } from "./metadata"

export const NOINDEX_FOLLOW: Robots = { index: false, follow: true }
export const NOINDEX_NOFOLLOW: Robots = { index: false, follow: false }

/** Absolute URL of a store page in a given language. */
export const pageUrl = (path: string, locale: SiteLocale = "en") =>
  `${getBaseURL()}${localizedPath(path, locale)}`

/**
 * hreflang set for a page. Only languages whose version exists and is
 * indexable are listed, and every listed version lists the others.
 */
export function hreflangFor(path: string, locales: SiteLocale[]) {
  if (locales.length < 2) return undefined
  const languages: Record<string, string> = {}
  for (const locale of locales) {
    languages[LOCALE_BCP47[locale]] = pageUrl(path, locale)
  }
  languages["x-default"] = pageUrl(path, "en")
  return languages
}

export type PageMetaInput = {
  /** Path without country/locale prefix, e.g. "/products/blue-mug". */
  path: string
  locale: SiteLocale
  title: string
  description: string
  /** Languages with an indexable version of this page. Default: all of the shop's languages. */
  indexableLocales?: SiteLocale[]
  robots?: Robots
  /** Canonical override (e.g. listing pages with filters point to the clean URL). */
  canonicalPath?: string
  images?: OgImage[]
  type?: "website" | "article" | "product" | "profile"
}

export function buildPageMeta(input: PageMetaInput): Metadata {
  const indexable = (input.indexableLocales ?? siteLocales()).filter((locale) =>
    siteLocales().includes(locale)
  )
  const selfIndexable = indexable.includes(input.locale) && input.robots?.index !== false
  const canonical = pageUrl(input.canonicalPath ?? input.path, input.locale)
  const images = input.images?.length
    ? input.images
    : [{ url: storeShareImage(), alt: storeName() }]
  const otherLocales = indexable.filter((l) => l !== input.locale)

  const socialTitle =
    input.title === storeName() ? input.title : `${input.title} | ${storeName()}`

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical,
      languages:
        selfIndexable && !input.canonicalPath
          ? hreflangFor(input.path, indexable)
          : undefined,
    },
    robots: input.robots ?? (selfIndexable ? undefined : NOINDEX_FOLLOW),
    openGraph: {
      type: input.type ?? "website",
      title: socialTitle,
      description: input.description,
      url: canonical,
      siteName: storeName(),
      locale: OG_LOCALE[input.locale],
      alternateLocale: otherLocales.map((l) => OG_LOCALE[l]),
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: input.description,
      images: images.map((img) => (typeof img === "string" ? img : img.url)),
    },
  }
}

/** Trim to a search-result friendly length on a word boundary. */
export function clampText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const space = cut.lastIndexOf(" ")
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[,.;:\-–—\s]+$/, "")}…`
}
