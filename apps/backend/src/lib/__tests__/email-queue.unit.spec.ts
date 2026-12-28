import {
  deadLetterAction,
  EMAIL_DEAD_MAX_AGE_MS,
  EMAIL_DEAD_RETRY_AFTER_MS,
  isFinalEmailAttempt,
  retryDelayMs,
} from "../email-queue"

describe("email queue retry policy", () => {
  it("backs off from 30 seconds up to one hour", () => {
    expect(retryDelayMs(1)).toBe(30_000)
    expect(retryDelayMs(2)).toBe(60_000)
    expect(retryDelayMs(3)).toBe(120_000)
    expect(retryDelayMs(8)).toBe(60 * 60 * 1000)
  })

  it("stops the short retry loop after eight attempts", () => {
    expect(isFinalEmailAttempt(7)).toBe(false)
    expect(isFinalEmailAttempt(8)).toBe(true)
  })

  it("revives a dead letter after six hours and drops it after seven days", () => {
    const enqueuedAt = new Date(0).toISOString()
    expect(deadLetterAction(enqueuedAt, 0, EMAIL_DEAD_RETRY_AFTER_MS - 1)).toBe(
      "wait"
    )
    expect(deadLetterAction(enqueuedAt, 0, EMAIL_DEAD_RETRY_AFTER_MS)).toBe(
      "revive"
    )
    expect(
      deadLetterAction(enqueuedAt, 0, EMAIL_DEAD_MAX_AGE_MS + 1)
    ).toBe("drop")
  })
})
