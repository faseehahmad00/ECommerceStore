import { PHONE_ERROR } from "@lib/util/phone"
import type { MessageKey, Translator } from "./index"

/**
 * Server actions and API routes answer in English. Show the messages we know
 * in the page language; anything else is shown as sent.
 */
const SERVER_ERRORS: Record<string, MessageKey> = {
  "Please enter your full name.": "checkout.err.name",
  [PHONE_ERROR]: "checkout.err.phone",
  "Please enter a valid email address.": "checkout.err.email",
  "Please enter your delivery address.": "checkout.err.address",
  "Please enter your city.": "checkout.err.city",
  "The bank transfer discount could not be applied. Please try again.": "checkout.err.bank",
  "Please choose a delivery method.": "checkout.err.shipping",
  "Payment is not available right now. Please try again.": "checkout.err.payment",
  "Could not place your order. Please try again.": "checkout.err.placeOrder",
  "No cart found.": "checkout.err.noCart",
  "Could not reload cart after saving delivery details.": "checkout.err.reload",
  "Invalid email or password": "err.invalidLogin",
  "Identity with email already exists": "err.identityExists",
  "Email is required.": "err.emailRequired",
  "Passwords do not match.": "err.passwordsMismatch",
  "Current password is required.": "err.currentPassword",
  "Please sign in again to change your password.": "err.signInAgain",
  "This reset link is invalid.": "err.resetInvalid",
  "Password must be at least 8 characters.": "err.passwordShort",
  "Choose a stronger password — that one is too common.": "err.passwordCommon",
  "Could not add to cart.": "err.addToCart",
  "Select a product variant.": "err.selectVariant",
}

export function localizeServerError(message: string, t: Translator): string {
  const trimmed = message.trim().replace(/^(Fetch)?Error:\s*/, "")
  const key = SERVER_ERRORS[trimmed]
  if (key) return t(key)
  if (trimmed.startsWith("This code can’t be used on this order")) {
    return t("promo.rejected")
  }
  return message
}
