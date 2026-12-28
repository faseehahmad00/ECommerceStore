/**
 * In-memory auth rate limit for the shop host proxy (N-6).
 * Complements backend authRateLimitBackup and Cloudflare WAF.
 */

const WINDOW_MS = 15 * 60_000
const MAX_ATTEMPTS = 10

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export function clientIpFromHeaders(headers: Headers): string {
  // Cloudflare sets cf-connecting-ip itself; a client can spoof x-forwarded-for.
  const cf = headers.get("cf-connecting-ip")
  if (cf?.trim()) {
    return cf.trim()
  }
  const forwarded = headers.get("x-forwarded-for")
  if (forwarded?.trim()) {
    return forwarded.split(",")[0].trim()
  }
  return "unknown"
}

export function isAuthRateLimited(key: string): {
  limited: boolean
  retryAfterSec: number
} {
  const now = Date.now()
  let bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS }
    buckets.set(key, bucket)
  }
  if (bucket.count >= MAX_ATTEMPTS) {
    return {
      limited: true,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    }
  }
  bucket.count += 1
  buckets.set(key, bucket)
  return { limited: false, retryAfterSec: 0 }
}

/** Login + register only — not /emailpass/update (password reset submit). */
export function isCustomerAuthEntryPath(pathname: string): boolean {
  return (
    pathname === "/medusa-api/auth/customer/emailpass" ||
    pathname === "/medusa-api/auth/customer/emailpass/register"
  )
}
