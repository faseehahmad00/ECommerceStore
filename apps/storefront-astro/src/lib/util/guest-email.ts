/**
 * Medusa needs an email on every order. A buyer who gives none gets this
 * address, which must never be shown or written to.
 * Same suffix as GUEST_EMAIL_SUFFIX in the backend's store-profile.ts.
 */
const GUEST_EMAIL_SUFFIX = "@guest.store.invalid"

export const guestEmail = (phone: string) => `${phone.replace(/\D/g, "")}${GUEST_EMAIL_SUFFIX}`

/** The address the buyer typed, or null when they gave none. */
export const buyerEmail = (email?: string | null) =>
  email && !email.endsWith(GUEST_EMAIL_SUFFIX) ? email : null
