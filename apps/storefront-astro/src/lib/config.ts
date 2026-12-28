import Medusa, { type FetchArgs, type FetchInput } from "@medusajs/js-sdk"

import { LOCALE_BCP47 } from "@lib/router/locale"
import { getRequestStore } from "@lib/server/request-store"
import { storeConfig } from "@lib/store-config"

// Browser calls go through the same-origin /medusa-api proxy. Server calls go
// straight to the Medusa process.
const publicBackendUrl =
  import.meta.env.PUBLIC_MEDUSA_BACKEND_URL || "/medusa-api"
const isServer = typeof window === "undefined"
const MEDUSA_BACKEND_URL = isServer
  ? process.env.MEDUSA_BACKEND_INTERNAL_URL ||
    (publicBackendUrl.startsWith("/") ? "http://127.0.0.1:9000" : publicBackendUrl)
  : publicBackendUrl.startsWith("/")
    ? `${window.location.origin}${publicBackendUrl}`
    : publicBackendUrl

export const sdk = new Medusa({
  baseUrl: MEDUSA_BACKEND_URL,
  debug: false,
})

/** Public, cookie-free reads that are safe to share between visitors. */
const CACHEABLE_PREFIXES = [
  "/store/products",
  "/store/product-categories",
  "/store/collections",
  "/store/regions",
  "/store/locales",
  "/store/search",
  "/store/custom",
  "/store/product-reviews",
  "/store/postex/cities",
]

type NextFetchOptions = { tags?: string[]; revalidate?: number | false }
type ExtendedInit = FetchArgs & {
  next?: NextFetchOptions
  cache?: RequestCache
}

const originalFetch = sdk.client.fetch.bind(sdk.client)

sdk.client.fetch = async <T>(input: FetchInput, init?: ExtendedInit): Promise<T> => {
  const { next, cache: _cacheMode, ...rest } = init ?? {}
  const headers: Record<string, string | null> = {
    ...((rest.headers as Record<string, string | null>) ?? {}),
  }

  // The key comes with the store settings, so it is added per call.
  const { publishable_key } = storeConfig()
  if (publishable_key) {
    headers["x-publishable-api-key"] ??= publishable_key
  }

  const store = getRequestStore()
  // Pass the shopper's Cloudflare IP on server-side calls, so the backend's
  // login rate limit counts each shopper, not the storefront server as one.
  const shopperIp = store?.request.headers.get("cf-connecting-ip")?.trim()
  if (shopperIp) {
    headers["cf-connecting-ip"] ??= shopperIp
  }
  const locale = store ? LOCALE_BCP47[store.locale] : undefined
  if (locale && store?.locale !== "en") {
    headers["x-medusa-locale"] ??= locale
  }
  const finalInit: FetchArgs = { ...rest, headers }

  const path = typeof input === "string" ? input : input.toString()
  const method = (rest.method || "GET").toUpperCase()
  const cacheable =
    isServer &&
    next !== undefined &&
    next.revalidate !== 0 &&
    !headers.authorization &&
    CACHEABLE_PREFIXES.some((prefix) => path.startsWith(prefix)) &&
    (method === "GET" || path === "/store/search")

  if (!cacheable) {
    return originalFetch<T>(input, finalInit)
  }

  const { cached } = await import("@lib/server/data-cache")
  const key = JSON.stringify([
    method,
    path,
    rest.query ?? null,
    method === "GET" ? null : rest.body ?? null,
    headers["x-medusa-locale"] ?? null,
  ])
  const ttl = typeof next.revalidate === "number" ? next.revalidate : 300
  const tags = (next.tags ?? []).filter((tag) => !/-[0-9a-f-]{36}$/.test(tag))
  return cached(key, { ttl, tags }, () => originalFetch<T>(input, finalInit))
}
