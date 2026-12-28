/**
 * Request-scoped state shared by Astro pages, API routes, the RPC endpoint and
 * the data layer (cookies, headers, locale, cache mode).
 *
 * The AsyncLocalStorage instance is published on globalThis by the server-only
 * module ./request-context. This file stays import-safe for browser bundles: in
 * the browser getRequestStore() simply returns undefined.
 */
import type { AstroCookies } from "astro"
import type { SiteLocale } from "@lib/router/locale"

export type RequestStore = {
  request: Request
  url: URL
  cookies: AstroCookies
  locale: SiteLocale
  countryCode: string
  /**
   * Public (cacheable) render: cookie reads return nothing, so a cached page can
   * never contain one visitor's cart, session or account data.
   */
  publicRender: boolean
  /** Background work to finish after the response (replacement for next/server `after`). */
  pending: Promise<unknown>[]
}

type StoreHolder = { getStore(): RequestStore | undefined }

const KEY = "__storeRequestStorage__"

export function getRequestStore(): RequestStore | undefined {
  if (typeof window !== "undefined") return undefined
  const holder = (globalThis as Record<string, unknown>)[KEY] as StoreHolder | undefined
  return holder?.getStore()
}

export function requireRequestStore(): RequestStore {
  const store = getRequestStore()
  if (!store) {
    throw new Error("No request context: called outside an Astro request.")
  }
  return store
}

export const REQUEST_STORAGE_KEY = KEY
