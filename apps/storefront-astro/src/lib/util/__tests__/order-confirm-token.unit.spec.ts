import assert from "node:assert/strict"
import { createHmac } from "node:crypto"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const require = createRequire(fileURLToPath(import.meta.url))
const rulesPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../../../scripts/shared-secret-rules.js"
)
const { validateSharedSecret } = require(rulesPath) as {
  validateSharedSecret: (name: string, raw: string | undefined) => string | null
}

/** Mirror storefront mintOrderConfirmToken HMAC (kept in sync intentionally). */
function mint(orderId: string, secret: string, ttlSeconds = 60): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  const payload = `${orderId}.${exp}`
  const sig = createHmac("sha256", secret).update(payload).digest("base64url")
  return `${exp}.${sig}`
}

test("storefront mint HMAC matches shared secret rules + backend shape", () => {
  const secret = "d".repeat(32)
  assert.equal(validateSharedSecret("ORDER_CONFIRM_SECRET", secret), null)
  const orderId = "order_storefront_1"
  const token = mint(orderId, secret)
  const [expRaw, sig] = token.split(".")
  assert.ok(expRaw && sig)
  const expected = createHmac("sha256", secret)
    .update(`${orderId}.${Number(expRaw)}`)
    .digest("base64url")
  assert.equal(sig, expected)
})

test("shared secret rules reject weak storefront secrets", () => {
  assert.match(
    validateSharedSecret(
      "ORDER_CONFIRM_SECRET",
      "replace-with-a-long-random-secret"
    ) || "",
    /placeholder/
  )
})

/** Mirror storefront verifyOrderConfirmToken (kept in sync intentionally). */
function verify(orderId: string, token: string, secret: string): boolean {
  const cleaned = token.trim()
  const [expRaw, sig] = cleaned.split(".")
  if (!expRaw || !sig) {
    return false
  }
  const exp = Number(expRaw)
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false
  }
  const expected = createHmac("sha256", secret)
    .update(`${orderId}.${exp}`)
    .digest("base64url")
  return sig === expected
}

test("mint and verify round-trip with shared secret", () => {
  const secret = "e".repeat(32)
  assert.equal(validateSharedSecret("ORDER_CONFIRM_SECRET", secret), null)
  const orderId = "order_roundtrip_1"
  const token = mint(orderId, secret, 3600)
  assert.equal(verify(orderId, token, secret), true)
  assert.equal(verify("order_other", token, secret), false)
  assert.equal(verify(orderId, ` ${token} `, secret), true)
  assert.equal(verify(orderId, "not-a-token", secret), false)
})
