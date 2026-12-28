import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { createAttemptCounter } from "../../lib/attempt-counter"
import { clientIp } from "../../lib/client-ip"

/** 15-minute window — matches storefront login UX and CF checklist (N-6). */
const WINDOW_MS = 15 * 60_000
const MAX_ATTEMPTS = 10

const attempts = createAttemptCounter({
  prefix: "store:auth-attempts:",
  windowMs: WINDOW_MS,
})

export function bucketKey(req: MedusaRequest): string {
  const path = (req.path || req.url || "").split("?")[0]
  // Change password checks the current password: limit guesses per account,
  // so a stolen session cannot brute-force it from many IPs.
  const actorId = (req as MedusaRequest & { auth_context?: { actor_id?: string } })
    .auth_context?.actor_id
  if (path.endsWith("/customers/me/password") && actorId) {
    return `password:${actorId}`
  }
  const scope = path.includes("/auth/user")
    ? "user"
    : path.includes("/auth/customer")
      ? "customer"
      : "auth"
  return `${scope}:${clientIp(req)}`
}

/**
 * Backup for the Cloudflare WAF rate limit (N-6): count emailpass attempts on
 * entry (not after the response), return 429 after the threshold, clear the
 * count on a successful response. Covers customer and user emailpass login,
 * register and change password.
 *
 * Counts live in Redis (shared, survive restarts) and fall back to process
 * memory without it. The IP is Cloudflare's cf-connecting-ip, never
 * X-Forwarded-For, which a client can set to anything.
 */
export async function authRateLimitBackup(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const key = bucketKey(req)
  const { count, resetInMs } = await attempts.attempt(key)

  if (count > MAX_ATTEMPTS) {
    res.setHeader("Retry-After", String(Math.max(1, Math.ceil(resetInMs / 1000))))
    res.status(429).json({
      message: "Too many login attempts. Try again later.",
    })
    return
  }

  res.on("finish", () => {
    const status = res.statusCode || 200
    if (status < 400) {
      void attempts.clear(key)
    }
  })

  next()
}
