import { createHmac } from "crypto"
import { hasValidIngestKey, insightsIngestKey } from "../insights-ingest-key"

const SECRET = "a-test-secret-that-is-long-enough-1234567890"

describe("insights ingest key", () => {
  it("accepts the key derived from the shared secret", () => {
    const key = insightsIngestKey(SECRET)
    expect(hasValidIngestKey(key, SECRET)).toBe(true)
    expect(hasValidIngestKey([key], SECRET)).toBe(true)
  })

  it("matches the storefront's derivation", () => {
    const storefront = createHmac("sha256", SECRET)
      .update("storefront-insights-ingest-v1")
      .digest("base64url")
    expect(hasValidIngestKey(storefront, SECRET)).toBe(true)
  })

  it("rejects a missing, wrong or truncated key", () => {
    const key = insightsIngestKey(SECRET)
    expect(hasValidIngestKey(undefined, SECRET)).toBe(false)
    expect(hasValidIngestKey("", SECRET)).toBe(false)
    expect(hasValidIngestKey(key.slice(1), SECRET)).toBe(false)
    expect(hasValidIngestKey(insightsIngestKey(SECRET + "x"), SECRET)).toBe(false)
  })

  it("rejects everything when the secret is missing or a placeholder", () => {
    expect(hasValidIngestKey(insightsIngestKey("x".repeat(40)), undefined)).toBe(false)
    const placeholder = "replace-with-a-long-random-secret"
    expect(hasValidIngestKey(insightsIngestKey(placeholder), placeholder)).toBe(false)
  })
})
