import { validateSharedSecret } from "../../../../../scripts/shared-secret-rules"

describe("shared-secret-rules", () => {
  const secret = "c".repeat(32)

  it("accepts strong secrets", () => {
    expect(validateSharedSecret("ORDER_CONFIRM_SECRET", secret)).toBeNull()
  })

  it("rejects empty, whitespace, short, and placeholders", () => {
    expect(validateSharedSecret("ORDER_CONFIRM_SECRET", "")).toMatch(/empty/)
    expect(validateSharedSecret("ORDER_CONFIRM_SECRET", "   ")).toMatch(/empty/)
    expect(validateSharedSecret("REVALIDATE_SECRET", "a".repeat(31))).toMatch(
      /32/
    )
    expect(
      validateSharedSecret("REVALIDATE_SECRET", "replace-with-secret-value-here")
    ).toMatch(/placeholder/)
    expect(
      validateSharedSecret("ORDER_CONFIRM_SECRET", "change-me-to-something-long")
    ).toMatch(/placeholder/)
  })
})
