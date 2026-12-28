import { storeProfile } from "./store-profile"

/**
 * The discount for paying by bank transfer. The percentage is set in Store
 * Front Assets; saving it keeps the promotion with this code in step.
 */
export const BANK_TRANSFER_PROMO_CODE = "BANKTRANSFER"

export const BANK_TRANSFER_PROMO_CLIENT_MESSAGE =
  "This discount is applied automatically when you pay by bank transfer. You cannot enter it as a code."

/** 0 when bank transfer or its discount is off. */
export const bankTransferDiscountPercent = () => {
  const { bank_transfer, bank_discount_percent } = storeProfile().checkout
  return bank_transfer ? bank_discount_percent : 0
}

export function normalizePromoCode(code: string | null | undefined): string {
  return String(code || "").trim().toUpperCase()
}

export function isBankTransferPromoCode(code: string | null | undefined): boolean {
  return normalizePromoCode(code) === BANK_TRANSFER_PROMO_CODE
}

/** Customer-facing name for an applied promotion code (emails, order pages). */
export function promotionDisplayLabel(code: string | null | undefined): string {
  return isBankTransferPromoCode(code) ? "Bank transfer discount" : String(code || "")
}

export function isBankTransferPayment(method: unknown): boolean {
  return String(method || "").trim().toLowerCase() === "bank_transfer"
}

export function uniquePromoCodes(codes: Array<string | null | undefined>): string[] {
  const seen = new Set<string>()
  const next: string[] = []
  for (const code of codes) {
    const normalized = normalizePromoCode(code)
    if (!normalized || seen.has(normalized)) {
      continue
    }
    seen.add(normalized)
    next.push(normalized)
  }
  return next
}

export function withoutBankTransferPromo(
  codes: Array<string | null | undefined>
): string[] {
  return uniquePromoCodes(codes).filter((code) => !isBankTransferPromoCode(code))
}

export function withBankTransferPromo(
  codes: Array<string | null | undefined>
): string[] {
  return [...withoutBankTransferPromo(codes), BANK_TRANSFER_PROMO_CODE]
}

/**
 * The bank-transfer code is never client-entered. COD carts must not keep it; bank-transfer
 * carts get it from the server when the store gives that discount.
 */
export function promoCodesForPayment({
  existingCodes,
  incomingCodes,
  paymentMethod,
  discountPercent = bankTransferDiscountPercent(),
}: {
  existingCodes: Array<string | null | undefined>
  incomingCodes?: Array<string | null | undefined> | null
  paymentMethod: unknown
  discountPercent?: number
}): string[] {
  const source = incomingCodes ?? existingCodes
  return isBankTransferPayment(paymentMethod) && discountPercent > 0
    ? withBankTransferPromo(source)
    : withoutBankTransferPromo(source)
}

export function promoCodesChanged(
  current: Array<string | null | undefined>,
  next: Array<string | null | undefined>
): boolean {
  const a = uniquePromoCodes(current).sort()
  const b = uniquePromoCodes(next).sort()
  if (a.length !== b.length) {
    return true
  }
  return a.some((code, index) => code !== b[index])
}
