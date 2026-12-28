import { createHmac, timingSafeEqual } from "crypto"
import { resolveOrderConfirmSecret } from "./order-confirm-secret"

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7

function getSecret(): string {
  return resolveOrderConfirmSecret(process.env.ORDER_CONFIRM_SECRET)
}

/** Mint a confirmation token that the Medusa store middleware will accept. */
export function mintOrderConfirmToken(
  orderId: string,
  ttlSeconds: number = DEFAULT_TTL_SECONDS
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  const payload = `${orderId}.${exp}`
  const sig = createHmac("sha256", getSecret()).update(payload).digest("base64url")
  return `${exp}.${sig}`
}

/**
 * Same algorithm as apps/backend/src/lib/order-confirm-token.ts.
 * Storefront and backend MUST share ORDER_CONFIRM_SECRET.
 */
export function verifyOrderConfirmToken(
  orderId: string,
  token: string | null | undefined
): boolean {
  if (!token || typeof token !== "string") {
    return false
  }
  const cleaned = token.trim()
  const [expRaw, sig] = cleaned.split(".")
  if (!expRaw || !sig) {
    return false
  }
  const exp = Number(expRaw)
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false
  }
  let expected: string
  try {
    const payload = `${orderId}.${exp}`
    expected = createHmac("sha256", getSecret())
      .update(payload)
      .digest("base64url")
  } catch {
    return false
  }
  try {
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length) {
      return false
    }
    return timingSafeEqual(a, b)
  } catch {
    return false
  }
}
