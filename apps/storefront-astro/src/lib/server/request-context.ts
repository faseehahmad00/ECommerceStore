import { AsyncLocalStorage } from "node:async_hooks"

import type { APIContext } from "astro"

import { parseLocalizedPath } from "@lib/router/locale"
import { storeConfigLoaded } from "@lib/server/store-config"
import {
  REQUEST_STORAGE_KEY,
  type RequestStore,
} from "@lib/server/request-store"

const storage: AsyncLocalStorage<RequestStore> =
  ((globalThis as Record<string, unknown>)[REQUEST_STORAGE_KEY] as
    | AsyncLocalStorage<RequestStore>
    | undefined) ?? new AsyncLocalStorage<RequestStore>()

;(globalThis as Record<string, unknown>)[REQUEST_STORAGE_KEY] = storage

export function runWithRequest<T>(
  context: APIContext,
  fn: () => Promise<T>,
  originalPathname?: string
): Promise<T> {
  const parsed = parseLocalizedPath(originalPathname ?? context.url.pathname)
  const store: RequestStore = {
    request: context.request,
    url: context.url,
    cookies: context.cookies,
    locale: parsed.locale,
    countryCode: parsed.countryCode,
    publicRender: false,
    pending: [],
  }
  return storage.run(store, fn)
}

/**
 * Mark the current render as public and cacheable. Call at the top of a page's
 * frontmatter before any data is loaded.
 */
export function markPublicRender(
  context: {
    cache?: { set(v: { maxAge: number; swr?: number; tags?: string[] }): void }
    response?: { headers: Headers }
  },
  options: { maxAge: number; swr?: number; tags?: string[] }
) {
  // Never keep a page that was rendered before the store settings were known.
  if (!storeConfigLoaded()) {
    markPrivateRender(context)
    return
  }
  const store = storage.getStore()
  if (store) store.publicRender = true
  const swr = options.swr ?? options.maxAge * 4
  context.cache?.set({ maxAge: options.maxAge, swr, tags: ["store-config", ...(options.tags ?? [])] })
  // Browsers revalidate every time; Cloudflare and our memory cache hold the page.
  context.response?.headers.set(
    "Cache-Control",
    `public, max-age=0, s-maxage=${options.maxAge}, stale-while-revalidate=${swr}`
  )
}

/** Private page (cart, account, checkout): never stored by any cache. */
type CacheControl = { set?: (value: false) => void }

export function markPrivateRender(context: {
  cache?: unknown
  response?: { headers: Headers }
}) {
  ;(context.cache as CacheControl | undefined)?.set?.(false)
  context.response?.headers.set("Cache-Control", "private, no-store")
}

/**
 * Backend briefly unreachable: 503 + Retry-After tells crawlers to come back
 * later instead of dropping the URL (which a 404 would do). Never cached.
 */
export function markUnavailable(context: {
  cache?: unknown
  response: { status?: number; headers: Headers }
}) {
  markPrivateRender(context)
  context.response.status = 503
  context.response.headers.set("Retry-After", "30")
}
