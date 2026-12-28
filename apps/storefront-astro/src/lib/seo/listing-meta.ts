import type { ListingResult } from "@lib/data/listing"
import type { SiteLocale } from "@lib/router/locale"

import { buildPageMeta, NOINDEX_FOLLOW } from "./page-meta"

type ListingMetaInput = {
  path: string
  locale: SiteLocale
  title: string
  description: string
  result: ListingResult
  /** Any filter, sort or search applied on top of the page's own scope. */
  filtered: boolean
  /** Where a filtered view should point canonically (default: the clean page). */
  filteredCanonical?: string
  indexableLocales?: SiteLocale[]
}

/**
 * Listing SEO rules:
 * - clean page 1: indexable, hreflang
 * - ?page=N: indexable, self-canonical (Google treats each page on its own)
 * - filters / sort / search / out-of-range or empty pages: noindex, follow,
 *   canonical to the clean listing
 */
export function buildListingMeta(input: ListingMetaInput) {
  const { result } = input
  const outOfRange = result.page > result.totalPages
  const empty = !result.failed && result.total === 0
  const pageSuffix =
    result.page > 1 ? (input.locale === "ur" ? ` — صفحہ ${result.page}` : ` — Page ${result.page}`) : ""

  if (input.filtered || outOfRange || empty || result.failed) {
    return buildPageMeta({
      path: input.path,
      locale: input.locale,
      title: `${input.title}${pageSuffix}`,
      description: input.description,
      canonicalPath: input.filteredCanonical ?? input.path,
      robots: NOINDEX_FOLLOW,
    })
  }
  if (result.page > 1) {
    return buildPageMeta({
      path: input.path,
      locale: input.locale,
      title: `${input.title}${pageSuffix}`,
      description: input.description,
      canonicalPath: `${input.path}?page=${result.page}`,
      indexableLocales: input.indexableLocales,
    })
  }
  return buildPageMeta({
    path: input.path,
    locale: input.locale,
    title: input.title,
    description: input.description,
    indexableLocales: input.indexableLocales,
  })
}
