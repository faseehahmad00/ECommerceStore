import { useMemo } from "react"

import { usePathname } from "@lib/router/navigation"
import { parseLocalizedPath, type SiteLocale } from "@lib/router/locale"
import { getRequestStore } from "@lib/server/request-store"
import { storeLocale } from "@lib/store-config"

import { en, type Messages } from "./en"
import { ur } from "./ur"

export type { Messages }
export type MessageKey = keyof Messages

const DICTIONARIES: Record<SiteLocale, Messages> = { en, ur }

/** Translate a key, filling {placeholders}. Falls back to English. */
export function translate(
  locale: SiteLocale,
  key: MessageKey,
  values?: Record<string, string | number>
): string {
  const template = DICTIONARIES[locale]?.[key] ?? en[key] ?? String(key)
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (_, name) =>
    values[name] === undefined ? `{${name}}` : String(values[name])
  )
}

export type Translator = (key: MessageKey, values?: Record<string, string | number>) => string

export const getTranslator = (locale: SiteLocale): Translator => (key, values) =>
  translate(locale, key, values)

/** Locale of the current request (server) or page (browser). */
export function currentLocale(): SiteLocale {
  if (typeof window !== "undefined") {
    return parseLocalizedPath(window.location.pathname).locale
  }
  return getRequestStore()?.locale ?? "en"
}

export function useLocale(): SiteLocale {
  const pathname = usePathname()
  return parseLocalizedPath(pathname).locale
}

export function useT(): Translator {
  const locale = useLocale()
  return useMemo(() => getTranslator(locale), [locale])
}

/** Number formatting with Latin digits in the style of the shop's country. */
export const formatNumber = (value: number) => value.toLocaleString(storeLocale())
