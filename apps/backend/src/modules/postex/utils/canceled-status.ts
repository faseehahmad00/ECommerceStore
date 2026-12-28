/**
 * PostEx track codes / labels that mean the booking is no longer active.
 * 0002 = Booking Cancelled by Merchant / Returned (guide); live UI also shows
 * "Un-Assigned By Me" with code 0002 after merchant cancel.
 */
const CANCELED_STATUS_CODES = new Set(["0002"])

const CANCELED_STATUS_PATTERN =
  /cancel|cancelled|canceled|un-?assigned|unbooked by|booking cancelled/i

export function isPostexCanceledStatus(input: {
  status?: string | null
  status_code?: string | null
  status_history?: string | null
}): boolean {
  if (input.status_code && CANCELED_STATUS_CODES.has(String(input.status_code))) {
    return true
  }
  if (input.status && CANCELED_STATUS_PATTERN.test(input.status)) {
    return true
  }

  if (!input.status_history) {
    return false
  }

  try {
    const history = JSON.parse(input.status_history) as Array<{
      transactionStatusMessage?: string
      transactionStatusMessageCode?: string
    }>
    if (!Array.isArray(history)) {
      return false
    }
    return history.some((entry) => {
      const code = entry.transactionStatusMessageCode
      if (code && CANCELED_STATUS_CODES.has(String(code))) {
        return true
      }
      return Boolean(
        entry.transactionStatusMessage &&
          CANCELED_STATUS_PATTERN.test(entry.transactionStatusMessage)
      )
    })
  } catch {
    return CANCELED_STATUS_PATTERN.test(input.status_history)
  }
}
