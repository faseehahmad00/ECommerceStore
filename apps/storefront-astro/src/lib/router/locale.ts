/**
 * URL-based locales. English lives at /us/..., Urdu (off unless the shop turns
 * it on) at /us/ur/... The first part is the shop's own country code.
 * Pure functions: safe on the server and in islands.
 */
import { storeCountry, storeLocale, urduEnabled } from "../store-config/index.ts"

export type SiteLocale = "en" | "ur"

export const defaultCountry = () => storeCountry()

/** Languages the shop shows its pages in. */
export const siteLocales = (): SiteLocale[] => (urduEnabled() ? ["en", "ur"] : ["en"])

/** BCP 47 codes sent to Medusa (x-medusa-locale) and used in hreflang. */
export const LOCALE_BCP47: Readonly<Record<SiteLocale, string>> = {
  get en() {
    return storeLocale()
  },
  ur: "ur-PK",
}

export const OG_LOCALE: Readonly<Record<SiteLocale, string>> = {
  get en() {
    return storeLocale().replace("-", "_")
  },
  ur: "ur_PK",
}

export type ParsedPath = {
  countryCode: string
  locale: SiteLocale
  /** Path after country and locale, always starting with "/" ("/" for home). */
  rest: string
}

export function parseLocalizedPath(pathname: string): ParsedPath {
  const segments = pathname.split("/").filter(Boolean)
  const countryCode = (segments[0] || defaultCountry()).toLowerCase()
  let index = 1
  let locale: SiteLocale = "en"
  if (segments[1] === "ur") {
    locale = "ur"
    index = 2
  }
  const rest = "/" + segments.slice(index).join("/")
  return { countryCode, locale, rest: rest === "/" ? "/" : rest.replace(/\/$/, "") }
}

/** Build a site path: localizedPath("/store", "ur") -> "/us/ur/store". */
export function localizedPath(
  path: string,
  locale: SiteLocale = "en",
  countryCode: string = defaultCountry()
): string {
  // Links set in the admin may point to other sites.
  if (/^https?:\/\//i.test(path)) return path
  const cut = path.search(/[?#]/)
  const pathname = cut === -1 ? path : path.slice(0, cut)
  const query = cut === -1 ? "" : path.slice(cut)
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`
  const prefix = locale === "ur" ? `/${countryCode}/ur` : `/${countryCode}`
  const full = normalized === "/" ? prefix : `${prefix}${normalized}`
  return `${full}${query}`
}

export const isRtl = (locale: SiteLocale) => locale === "ur"

/** The same page in the other language: /us/store <-> /us/ur/store. */
export function alternateLocalePath(pathname: string, search = ""): string {
  const parsed = parseLocalizedPath(pathname)
  const target: SiteLocale = parsed.locale === "ur" ? "en" : "ur"
  return localizedPath(`${parsed.rest}${search}`, target, parsed.countryCode)
}
