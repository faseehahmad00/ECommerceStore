/**
 * Place of a product in the default order of listings: `metadata.sort_group`,
 * a whole number from 0 (first) up. Products without one count as 0.
 */
export function resolveSortGroup(product: {
  metadata?: Record<string, unknown> | null
}): number {
  const raw = product.metadata?.sort_group
  const value = typeof raw === "string" && raw.trim() ? Number(raw) : raw
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0
}
