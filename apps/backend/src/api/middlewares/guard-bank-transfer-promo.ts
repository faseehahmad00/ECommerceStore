import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateCartWorkflow } from "@medusajs/medusa/core-flows"
import { loadStoreProfile } from "../../lib/store-profile"
import {
  BANK_TRANSFER_PROMO_CLIENT_MESSAGE,
  isBankTransferPayment,
  isBankTransferPromoCode,
  promoCodesChanged,
  promoCodesForPayment,
} from "../../lib/bank-transfer"

type CartPromoState = {
  paymentMethod: unknown
  codes: string[]
}

function cartIdFromRequest(req: MedusaRequest): string | undefined {
  const params = req.params as Record<string, string | undefined>
  return params.id || params.cart_id
}

function normalizeIncomingCodes(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null
  }
  return value.map((code) => String(code ?? ""))
}

async function loadCartPromoState(
  req: MedusaRequest,
  cartId: string
): Promise<CartPromoState> {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart",
    fields: ["id", "metadata", "promotions.code"],
    filters: { id: cartId },
  })
  const cart = (Array.isArray(data) ? data[0] : data) as
    | {
        metadata?: { payment_method?: unknown } | null
        promotions?: Array<{ code?: string | null }> | null
      }
    | undefined
  return {
    paymentMethod: cart?.metadata?.payment_method,
    codes: (cart?.promotions || [])
      .map((promotion) => promotion.code)
      .filter((code): code is string => Boolean(code)),
  }
}

function nextPaymentMethod(
  body: Record<string, unknown>,
  existingPayment: unknown
): unknown {
  const metadata = body.metadata
  if (metadata && typeof metadata === "object" && "payment_method" in metadata) {
    return (metadata as { payment_method?: unknown }).payment_method
  }
  return existingPayment
}

/**
 * The bank-transfer code is a server-managed bank-transfer discount. Strip it from
 * client-entered promo_codes unless the cart is paying by bank transfer.
 */
export async function guardBankTransferPromo(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const cartId = cartIdFromRequest(req)
  if (!cartId) {
    next()
    return
  }

  const body = (req.body || {}) as Record<string, unknown>
  const path = (req.path || req.url || "").split("?")[0]
  const isComplete = /\/complete\/?$/.test(path)
  const isPromotionsAdd = /\/promotions\/?$/.test(path)

  let existing: CartPromoState
  try {
    await loadStoreProfile(req.scope)
    existing = await loadCartPromoState(req, cartId)
  } catch {
    next()
    return
  }

  const paymentMethod = nextPaymentMethod(body, existing.paymentMethod)
  const incomingCodes = normalizeIncomingCodes(body.promo_codes)

  // Customers can never type the bank-transfer code themselves. It is only
  // added by the server when the cart's payment method is bank transfer.
  if (
    incomingCodes?.some((code) => isBankTransferPromoCode(code)) &&
    !isBankTransferPayment(paymentMethod)
  ) {
    res.status(400).json({ message: BANK_TRANSFER_PROMO_CLIENT_MESSAGE })
    return
  }

  // POST /store/carts/:id/promotions only adds codes; the list above is not the
  // cart's full set, so stop after the check instead of rewriting promo_codes.
  if (isPromotionsAdd) {
    next()
    return
  }
  const nextCodes = promoCodesForPayment({
    existingCodes: existing.codes,
    incomingCodes,
    paymentMethod,
  })

  // Medusa handlers read validatedBody, so mutating req.body.promo_codes is not
  // enough when the client only changes payment_method metadata. Always apply
  // the corrected list through the cart workflow when codes must change.
  if (promoCodesChanged(existing.codes, nextCodes)) {
    try {
      await updateCartWorkflow(req.scope).run({
        input: {
          id: cartId,
          promo_codes: nextCodes,
        },
      })
    } catch (error) {
      // When the shopper typed a code, say what was wrong with that code
      // (for example "The promotion code X is invalid") instead of blaming
      // the bank transfer discount.
      const typedOtherCode = incomingCodes?.some(
        (code) => !isBankTransferPromoCode(code) && !existing.codes.includes(code)
      )
      // Workflow failures are not always Error instances; read message safely.
      const raw = (error as { message?: unknown } | null)?.message
      // Only pass on the promotion messages shoppers should see; anything
      // else (database or internal errors) gets the generic text.
      const detail =
        typeof raw === "string" && /^The promotion code .{1,80} is (invalid|not applicable|expired)/i.test(raw)
          ? raw.slice(0, 200)
          : ""
      res.status(400).json({
        message:
          typedOtherCode && detail
            ? detail
            : "Bank transfer discount could not be applied. Choose another payment method or try again.",
      })
      return
    }
  }

  if (!isComplete && (incomingCodes || promoCodesChanged(existing.codes, nextCodes))) {
    body.promo_codes = nextCodes
  }

  next()
}
