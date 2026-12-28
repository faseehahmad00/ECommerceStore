/**
 * Routing hooks for React islands, with the same call shapes the storefront
 * components already use (usePathname, useSearchParams, useParams, useRouter).
 *
 * The site is a multi-page app: navigating to another path is a real page load.
 * Changes to the query string on the same path (checkout steps, search filters)
 * use the History API and notify subscribers without reloading.
 */
import { useMemo, useSyncExternalStore } from "react"

import { getRequestStore } from "@lib/server/request-store"
import { defaultCountry, parseLocalizedPath } from "./locale"

export { notFound, redirect } from "./signals"
export { rethrowSignals as unstable_rethrow } from "./signals"

const LOCATION_EVENT = "store:locationchange"

function serverUrl(): URL {
  return getRequestStore()?.url ?? new URL(`http://localhost/${defaultCountry()}`)
}

function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback)
  window.addEventListener(LOCATION_EVENT, callback)
  return () => {
    window.removeEventListener("popstate", callback)
    window.removeEventListener(LOCATION_EVENT, callback)
  }
}

/** Pathname as the visitor sees it (Urdu pages keep their /us/ur prefix). */
function originalServerPathname(): string {
  const store = getRequestStore()
  if (!store) return `/${defaultCountry()}`
  const parsed = parseLocalizedPath(store.url.pathname)
  if (store.locale === "ur" && parsed.locale !== "ur") {
    return `/${parsed.countryCode}/ur${parsed.rest === "/" ? "" : parsed.rest}`
  }
  return store.url.pathname
}

// React also calls the "server" snapshot in the browser while hydrating. There
// is no request store there, so it must read the real location; otherwise
// effects that run during hydration see the home page and navigate away.
const isBrowser = typeof window !== "undefined"

export function usePathname(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => (isBrowser ? window.location.pathname : originalServerPathname())
  )
}

export function useSearchParams(): URLSearchParams {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => (isBrowser ? window.location.search : serverUrl().search)
  )
  return useMemo(() => new URLSearchParams(search), [search])
}

export function useParams<
  T extends Record<string, string> = { countryCode: string }
>(): T {
  const pathname = usePathname()
  return useMemo(() => {
    const parsed = parseLocalizedPath(pathname)
    return { countryCode: parsed.countryCode, locale: parsed.locale } as unknown as T
  }, [pathname])
}

function isSamePath(url: URL) {
  return url.origin === window.location.origin && url.pathname === window.location.pathname
}

function navigate(href: string, mode: "push" | "replace", options?: { scroll?: boolean }) {
  const url = new URL(href, window.location.href)
  if (isSamePath(url)) {
    if (mode === "push") window.history.pushState(null, "", url)
    else window.history.replaceState(null, "", url)
    window.dispatchEvent(new Event(LOCATION_EVENT))
    if (options?.scroll !== false && mode === "push") window.scrollTo({ top: 0 })
    return
  }
  if (mode === "push") window.location.assign(url)
  else window.location.replace(url)
}

export type AppRouter = {
  push(href: string, options?: { scroll?: boolean }): void
  replace(href: string, options?: { scroll?: boolean }): void
  refresh(): void
  back(): void
  forward(): void
  prefetch(href: string): void
}

export const REFRESH_EVENT = "store:refresh"

const router: AppRouter = {
  push: (href, options) => navigate(href, "push", options),
  replace: (href, options) => navigate(href, "replace", options),
  // Islands that hold server data (cart, checkout, account) listen for
  // `store:refresh`, re-fetch, and call preventDefault(). Anything else reloads.
  refresh: () => {
    const event = new Event(REFRESH_EVENT, { cancelable: true })
    window.dispatchEvent(event)
    if (!event.defaultPrevented) window.location.reload()
  },
  back: () => window.history.back(),
  forward: () => window.history.forward(),
  prefetch: () => {},
}

const serverRouter: AppRouter = {
  push: () => {},
  replace: () => {},
  refresh: () => {},
  back: () => {},
  forward: () => {},
  prefetch: () => {},
}

export function useRouter(): AppRouter {
  return typeof window === "undefined" ? serverRouter : router
}
