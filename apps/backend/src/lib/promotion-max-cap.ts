/**
 * Optional max discount cap for percentage promotions.
 * Stored on promotion.metadata.max_discount_amount (in the currency of the promotion).
 */

export const PROMOTION_MAX_DISCOUNT_METADATA_KEY = "max_discount_amount"

type AdjustmentAction = {
  action: string
  code?: string
  amount?: number | string
  item_id?: string
  shipping_method_id?: string
  is_tax_inclusive?: boolean
  [key: string]: unknown
}

type PromotionCapInfo = {
  code: string
  isPercentage: boolean
  maxDiscountAmount: number | null
}

export function parseMaxDiscountAmount(
  metadata: Record<string, unknown> | null | undefined
): number | null {
  if (!metadata || typeof metadata !== "object") {
    return null
  }
  const raw = metadata[PROMOTION_MAX_DISCOUNT_METADATA_KEY]
  if (raw === null || raw === undefined || raw === "") {
    return null
  }
  const value = typeof raw === "number" ? raw : Number(String(raw).trim())
  if (!Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}

export function normalizeMaxDiscountAmountInput(
  value: unknown
): number | null | undefined {
  if (value === undefined) {
    return undefined
  }
  if (value === null || value === "") {
    return null
  }
  const num = typeof value === "number" ? value : Number(String(value).trim())
  if (!Number.isFinite(num) || num <= 0) {
    return null
  }
  return Math.round(num * 100) / 100
}

/**
 * Scale percentage-promo adjustments so their total never exceeds max_discount_amount.
 */
export function clampPromotionActions<T extends AdjustmentAction>(
  actions: T[],
  promotions: PromotionCapInfo[]
): T[] {
  if (!actions.length || !promotions.length) {
    return actions
  }

  const caps = new Map<string, number>()
  for (const promo of promotions) {
    if (!promo.isPercentage || promo.maxDiscountAmount == null) {
      continue
    }
    const code = promo.code?.trim()
    if (!code) {
      continue
    }
    caps.set(code.toUpperCase(), promo.maxDiscountAmount)
  }

  if (!caps.size) {
    return actions
  }

  const totals = new Map<string, number>()
  for (const action of actions) {
    if (
      action.action !== "addItemAdjustment" &&
      action.action !== "addShippingMethodAdjustment"
    ) {
      continue
    }
    const code = action.code?.trim().toUpperCase()
    if (!code || !caps.has(code)) {
      continue
    }
    const amount = Number(action.amount) || 0
    totals.set(code, (totals.get(code) || 0) + amount)
  }

  const scales = new Map<string, number>()
  for (const [code, total] of totals) {
    const cap = caps.get(code)
    if (cap == null || total <= cap || total <= 0) {
      continue
    }
    scales.set(code, cap / total)
  }

  if (!scales.size) {
    return actions
  }

  const remaining = new Map<string, number>()
  for (const [code, cap] of caps) {
    if (scales.has(code)) {
      remaining.set(code, cap)
    }
  }

  const adjustmentIndexes: number[] = []
  actions.forEach((action, index) => {
    const code = action.code?.trim().toUpperCase()
    if (
      code &&
      scales.has(code) &&
      (action.action === "addItemAdjustment" ||
        action.action === "addShippingMethodAdjustment")
    ) {
      adjustmentIndexes.push(index)
    }
  })

  return actions.map((action, index) => {
    const code = action.code?.trim().toUpperCase()
    if (!code || !scales.has(code)) {
      return action
    }
    if (
      action.action !== "addItemAdjustment" &&
      action.action !== "addShippingMethodAdjustment"
    ) {
      return action
    }

    const amount = Number(action.amount) || 0
    const scale = scales.get(code) || 1
    const left = remaining.get(code) ?? 0
    const isLast =
      adjustmentIndexes[adjustmentIndexes.length - 1] === index ||
      !adjustmentIndexes.slice(adjustmentIndexes.indexOf(index) + 1).some((i) => {
        const nextCode = actions[i]?.code?.trim().toUpperCase()
        return nextCode === code
      })

    let nextAmount = Math.round(amount * scale * 100) / 100
    if (isLast) {
      nextAmount = Math.round(left * 100) / 100
    } else {
      nextAmount = Math.min(nextAmount, left)
      remaining.set(code, Math.max(0, left - nextAmount))
    }

    return {
      ...action,
      amount: nextAmount,
    }
  })
}

export function mergeMaxDiscountIntoMetadata(
  metadata: Record<string, unknown> | null | undefined,
  maxDiscountAmount: number | null | undefined
): Record<string, unknown> {
  const next = {
    ...(metadata && typeof metadata === "object" ? metadata : {}),
  }
  if (maxDiscountAmount === undefined) {
    return next
  }
  if (maxDiscountAmount === null) {
    delete next[PROMOTION_MAX_DISCOUNT_METADATA_KEY]
    return next
  }
  next[PROMOTION_MAX_DISCOUNT_METADATA_KEY] = maxDiscountAmount
  return next
}
