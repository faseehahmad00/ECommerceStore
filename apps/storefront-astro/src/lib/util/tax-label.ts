type TaxLineLike = {
  rate?: number | null
  code?: string | null
  description?: string | null
  name?: string | null
}

type TaxableLike = {
  tax_lines?: TaxLineLike[] | null
}

/**
 * Prefer the first non-zero rate from item / shipping tax lines.
 */
export function resolveTaxRate(
  items?: TaxableLike[] | null,
  shippingMethods?: TaxableLike[] | null
): number | null {
  const lines = [
    ...(items || []).flatMap((item) => item.tax_lines || []),
    ...(shippingMethods || []).flatMap((method) => method.tax_lines || []),
  ]
  for (const line of lines) {
    if (typeof line.rate === "number" && Number.isFinite(line.rate)) {
      return line.rate
    }
  }
  return null
}

export function formatTaxLabel(rate?: number | null): string {
  if (typeof rate === "number" && Number.isFinite(rate) && rate > 0) {
    const pretty = Number.isInteger(rate) ? String(rate) : String(rate)
    return `Tax (${pretty}%)`
  }
  return "Tax"
}
