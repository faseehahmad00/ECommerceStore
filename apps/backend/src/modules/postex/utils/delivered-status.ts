/**
 * PostEx statuses that mean the parcel was delivered to the customer.
 * Live webhooks typically send orderStatus "Delivered"; track API uses
 * transactionStatusMessageCode "0005" in some journeys.
 */
const DELIVERED_STATUS_CODES = new Set(["0005"])

const DELIVERED_STATUS_PATTERN = /\bdelivered\b/i

export function isPostexDeliveredStatus(input: {
  status?: string | null
  status_code?: string | null
}): boolean {
  if (
    input.status_code &&
    DELIVERED_STATUS_CODES.has(String(input.status_code).trim())
  ) {
    return true
  }
  return Boolean(input.status && DELIVERED_STATUS_PATTERN.test(input.status))
}
