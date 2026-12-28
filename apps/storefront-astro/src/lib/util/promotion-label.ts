/** Mirrors backend promotion metadata key for max discount caps. */
export const PROMOTION_MAX_DISCOUNT_METADATA_KEY = "max_discount_amount"

type PromotionLike = {
  code?: string | null
  metadata?: Record<string, unknown> | null
  application_method?: {
    type?: string | null
    value?: string | number | null
  } | null
}

export function getPromotionMaxDiscountAmount(
  promotion: PromotionLike
): number | null {
  const raw = promotion.metadata?.[PROMOTION_MAX_DISCOUNT_METADATA_KEY]
  if (raw === null || raw === undefined || raw === "") {
    return null
  }
  const value = typeof raw === "number" ? raw : Number(String(raw).trim())
  if (!Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}
