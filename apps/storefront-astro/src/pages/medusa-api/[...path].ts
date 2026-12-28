import type { APIRoute } from "astro"

/**
 * Same-origin proxy to Medusa for browser calls (search, auth, cart).
 * Admin and user-auth paths are blocked in middleware before this runs.
 */
const BACKEND = (process.env.MEDUSA_BACKEND_INTERNAL_URL || "http://127.0.0.1:9000").replace(
  /\/$/,
  ""
)

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
])

export const ALL: APIRoute = async ({ params, request, url }) => {
  const path = params.path || ""
  if (!/^(store|auth\/customer|auth\/session|auth\/token|insights|health)(\/|$)/.test(path)) {
    return new Response(null, { status: 404 })
  }

  const target = `${BACKEND}/${path}${url.search}`
  const headers = new Headers()
  for (const [key, value] of request.headers) {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value)
  }
  headers.set("x-forwarded-host", url.host)
  headers.set("x-forwarded-proto", url.protocol.replace(":", ""))

  const hasBody = !["GET", "HEAD"].includes(request.method)
  let upstream: Response
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: "manual",
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    return new Response(JSON.stringify({ message: "Store is temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": "application/json", "Retry-After": "5" },
    })
  }

  const responseHeaders = new Headers()
  for (const [key, value] of upstream.headers) {
    const lower = key.toLowerCase()
    if (!HOP_BY_HOP.has(lower) && lower !== "content-encoding") {
      responseHeaders.append(key, value)
    }
  }
  if (!responseHeaders.has("cache-control")) {
    responseHeaders.set("Cache-Control", "private, no-store")
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
}
