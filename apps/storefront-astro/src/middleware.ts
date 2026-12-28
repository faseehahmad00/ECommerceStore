import { defineMiddleware } from "astro:middleware"

import {
  clientIpFromHeaders,
  isAuthRateLimited,
  isCustomerAuthEntryPath,
} from "@lib/util/auth-rate-limit"
import { storeCountry, urduEnabled } from "@lib/store-config"
import { registerRouteCache } from "@lib/server/cache"
import { runWithRequest } from "@lib/server/request-context"
import { ensureStoreConfig, storeConfigLoaded } from "@lib/server/store-config"

/** First path segments that are never wrapped in a country prefix. */
const RESERVED_FIRST_SEGMENTS = new Set([
  "api",
  "medusa-api",
  "ucp",
  "buy",
  "feeds",
  "img",
  "og",
  "404",
  "500",
  "_astro",
  "_image",
  "_server-islands",
  "sitemap.xml",
  "robots.txt",
  "favicon.ico",
  "brand",
  "llms.txt",
  ".well-known",
  "manifest.webmanifest",
])

const SECURITY_HEADERS: Record<string, string> = {
  Link: '</.well-known/ucp>; rel="ucp"',
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": "frame-ancestors 'self'",
  "Strict-Transport-Security": "max-age=31536000",
}

const withHeaders = (response: Response, pathname: string) => {
  // Responses from fetch() (proxy) and cached responses can be immutable.
  let res = response
  try {
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      if (!res.headers.has(key)) res.headers.set(key, value)
    }
  } catch {
    res = new Response(response.body, response)
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      if (!res.headers.has(key)) res.headers.set(key, value)
    }
  }
  if (/^\/[a-z]{2}(\/ur)?\/products\/[^/]+$/.test(pathname)) {
    res.headers.set("Vary", "Accept")
  }
  return res
}

const permanent = (location: string) =>
  new Response(null, { status: 301, headers: { Location: location } })

/** For redirects that depend on a setting: browsers must not remember them. */
const temporary = (location: string) =>
  new Response(null, { status: 302, headers: { Location: location } })

export const onRequest = defineMiddleware(async (context, next) => {
  registerRouteCache(context.cache)
  const { url, request } = context
  const pathname = url.pathname
  const firstSegment = pathname.split("/")[1]?.toLowerCase() || ""

  // The shop host never exposes admin or user-auth APIs (N-41, defense in depth).
  if (
    pathname === "/medusa-api/admin" ||
    pathname.startsWith("/medusa-api/admin/") ||
    pathname === "/medusa-api/auth/user" ||
    pathname.startsWith("/medusa-api/auth/user/")
  ) {
    return new Response(null, { status: 404 })
  }

  // N-6: rate-limit customer login and register before they reach Medusa.
  if (request.method === "POST" && isCustomerAuthEntryPath(pathname)) {
    const ip = clientIpFromHeaders(request.headers)
    const { limited, retryAfterSec } = isAuthRateLimited(`customer:${ip}:${pathname}`)
    if (limited) {
      return new Response(
        JSON.stringify({ message: "Too many login attempts. Try again later." }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(retryAfterSec),
          },
        }
      )
    }
  }

  await ensureStoreConfig()

  // Files, assets and APIs: no country handling.
  if (
    RESERVED_FIRST_SEGMENTS.has(firstSegment) ||
    firstSegment.startsWith("sitemap") ||
    /\.[a-z0-9]{2,5}$/i.test(pathname)
  ) {
    const response = await runWithRequest(context, () => next())
    return withHeaders(response, pathname)
  }

  // One URL per page: no trailing slash, lowercase country and locale segments.
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return permanent(`${pathname.replace(/\/+$/, "") || "/"}${url.search}`)
  }

  // Until the backend has answered once, the shop's country is not known yet.
  const country =
    storeConfigLoaded() || !/^[a-z]{2}$/.test(firstSegment) ? storeCountry() : firstSegment

  if (pathname === "/") {
    return temporary(`/${country}${url.search}`)
  }

  if (firstSegment !== country) {
    // Shop in the US: /de/... -> /us/..., /store -> /us/store
    const rest = /^[a-z]{2}$/i.test(firstSegment)
      ? pathname.slice(firstSegment.length + 1)
      : pathname
    return temporary(`/${country}${rest}${url.search}`)
  }
  if (pathname.split("/")[1] !== country) {
    return permanent(`/${country}${pathname.slice(3)}${url.search}`)
  }

  // Urdu pages: /us/ur/... renders the shared route with the Urdu locale.
  const segments = pathname.split("/")
  if (segments[2]?.toLowerCase() === "ur" && !urduEnabled()) {
    return temporary([`/${country}`, ...segments.slice(3)].join("/") + url.search)
  }
  if (segments[2]?.toLowerCase() === "ur" && segments[2] !== "ur") {
    return permanent(`/${country}/ur/${segments.slice(3).join("/")}`.replace(/\/$/, "") + url.search)
  }
  if (segments[2] === "ur") {
    context.locals.locale = "ur"
    context.locals.originalPathname = pathname
    const target = `/${country}${segments.length > 3 ? "/" + segments.slice(3).join("/") : ""}`
    const response = await runWithRequest(
      context,
      () => next(new URL(`${target}${url.search}`, url)),
      pathname
    )
    return withHeaders(response, pathname)
  }

  context.locals.locale = "en"
  context.locals.originalPathname = pathname
  const response = await runWithRequest(context, () => next())
  return withHeaders(response, pathname)
})
