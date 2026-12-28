import type { IncomingHttpHeaders } from "http"

function firstHeader(
  headers: IncomingHttpHeaders,
  name: string
): string | undefined {
  const raw = headers[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

/**
 * The shopper's IP for rate limits.
 *
 * Cloudflare sets cf-connecting-ip itself and overwrites any value a client
 * sends, so it is the only client header trusted here. The storefront forwards
 * it on its own server-side calls (login, register, insights). X-Forwarded-For
 * is ignored: behind Cloudflare a client can put anything in it, which would
 * give every request a fresh rate-limit bucket. Without Cloudflare (local dev)
 * the socket address is used.
 */
export function clientIp(req: {
  headers: IncomingHttpHeaders
  ip?: string
}): string {
  return firstHeader(req.headers, "cf-connecting-ip") || req.ip || "unknown"
}
