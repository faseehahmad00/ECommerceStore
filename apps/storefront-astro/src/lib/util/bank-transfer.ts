import { storeSettings } from "../store-config/index.ts"

/**
 * Discount for paying by bank transfer. The server adds it as a promotion with
 * this code; customers never type it. Same code as the backend's
 * src/lib/bank-transfer.ts.
 */
export const BANK_TRANSFER_PROMO_CODE = "BANKTRANSFER"
export const BANK_TRANSFER_PROMO_CLIENT_MESSAGE =
  "This discount is applied automatically when you pay by bank transfer. You cannot enter it as a code."

const checkout = () => storeSettings().checkout

/** On, and with an account to pay into. */
export const bankTransferEnabled = () =>
  checkout().bank_transfer && Boolean(checkout().account_number || checkout().iban)
export const cashOnDeliveryEnabled = () => checkout().cash_on_delivery

/** 0 when bank transfer or its discount is off. */
export const bankTransferDiscountPercent = () =>
  bankTransferEnabled() ? checkout().bank_discount_percent : 0

export function isBankTransferPromoCode(code: string | null | undefined): boolean {
  return String(code || "").trim().toUpperCase() === BANK_TRANSFER_PROMO_CODE
}

/** Customer-facing name for an applied promotion code. */
export function promotionDisplayLabel(code: string | null | undefined): string {
  return isBankTransferPromoCode(code) ? "Bank transfer discount" : String(code || "")
}

export type CheckoutPaymentMethod = "cod" | "bank_transfer"
