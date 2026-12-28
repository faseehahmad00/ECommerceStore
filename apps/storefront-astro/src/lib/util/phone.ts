/** Same rule as the backend (middlewares/normalize-cart-phone.ts). */
export const PHONE_ERROR =
  "Enter a valid phone number, with only digits and an optional + at the start"

/** "+1 (555) 010-0199" -> "+15550100199"; null when it is not a phone number. */
export const normalizePhone = (value: string | null | undefined): string | null => {
  const compact = (value ?? "").replace(/[\s().-]/g, "")
  return /^\+?\d{6,15}$/.test(compact) ? compact : null
}
