import { mintOrderConfirmToken, verifyOrderConfirmToken } from "../order-confirm-token"

describe("order-confirm-token", () => {
  const secret = "a".repeat(32)

  beforeEach(() => {
    process.env.ORDER_CONFIRM_SECRET = secret
  })

  afterEach(() => {
    delete process.env.ORDER_CONFIRM_SECRET
  })

  it("mints a token that verifies for the same order id", () => {
    const token = mintOrderConfirmToken("order_123")
    expect(verifyOrderConfirmToken("order_123", token)).toBe(true)
  })

  it("rejects a token for a different order id", () => {
    const token = mintOrderConfirmToken("order_123")
    expect(verifyOrderConfirmToken("order_other", token)).toBe(false)
  })

  it("rejects an expired token", () => {
    const token = mintOrderConfirmToken("order_123", -10)
    expect(verifyOrderConfirmToken("order_123", token)).toBe(false)
  })

  it("rejects malformed tokens", () => {
    expect(verifyOrderConfirmToken("order_123", null)).toBe(false)
    expect(verifyOrderConfirmToken("order_123", "not-a-token")).toBe(false)
    expect(verifyOrderConfirmToken("order_123", "123.")).toBe(false)
  })
})
