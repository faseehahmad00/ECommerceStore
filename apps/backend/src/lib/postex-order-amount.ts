type MoneyLike =
  | number
  | string
  | { numeric?: number | string; value?: number | string }
  | null
  | undefined

function toAmount(amount: MoneyLike): number {
  if (amount == null) {
    return 0
  }
  if (typeof amount === "number") {
    return Number.isFinite(amount) ? amount : 0
  }
  if (typeof amount === "string") {
    const parsed = Number(amount)
    return Number.isFinite(parsed) ? parsed : 0
  }
  if (typeof amount === "object") {
    if (amount.numeric != null) {
      return toAmount(amount.numeric)
    }
    if (amount.value != null) {
      return toAmount(amount.value)
    }
  }
  return 0
}

export function postexInvoicePayment(order: {
  total?: MoneyLike
  summary?: { total?: MoneyLike } | null
  metadata?: Record<string, unknown> | null
}): number {
  const method = order.metadata?.payment_method
  if (method === "bank_transfer") {
    return 0
  }
  const total =
    toAmount(order.total) || toAmount(order.summary?.total)
  return Math.max(0, Math.round(total))
}
