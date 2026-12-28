import { sdk } from "@lib/config"
import { getAuthHeaders, getCartId, getCacheTag } from "@lib/data/cookies"
import {
  BANK_TRANSFER_PROMO_CODE,
  bankTransferDiscountPercent,
  bankTransferEnabled,
  isBankTransferPromoCode,
  type CheckoutPaymentMethod,
} from "@lib/util/bank-transfer"
import { revalidateTag } from "@lib/server/cache"
import { after } from "@lib/server/cache"
import { NextResponse, type NextRequest } from "@lib/server/next-server"


function parseMethod(value: unknown): CheckoutPaymentMethod {
  return value === "bank_transfer" ? "bank_transfer" : "cod"
}

/**
 * Sets checkout payment method and adds or removes the bank transfer discount.
 * The browser never submits the bank-transfer code.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { method?: string }
    const method = parseMethod(body.method)
    const isBank = method === "bank_transfer"
    if (isBank && !bankTransferEnabled()) {
      return NextResponse.json(
        { ok: false, error: "Payment is not available right now. Please try again." },
        { status: 400 }
      )
    }
    const wantsDiscount = isBank && bankTransferDiscountPercent() > 0
    const cartId = await getCartId()
    if (!cartId) {
      return NextResponse.json({ ok: false, error: "No cart found." }, { status: 400 })
    }

    const headers = { ...(await getAuthHeaders()) }
    const { cart: existing } = await sdk.store.cart.retrieve(
      cartId,
      { fields: "id,*metadata,*promotions" },
      headers
    )
    if (!existing) {
      return NextResponse.json({ ok: false, error: "No cart found." }, { status: 400 })
    }

    const otherCodes = (existing.promotions || [])
      .map((promotion) => promotion.code?.trim().toUpperCase())
      .filter((code): code is string => Boolean(code) && !isBankTransferPromoCode(code))
    const promo_codes =
      wantsDiscount
        ? [...otherCodes, BANK_TRANSFER_PROMO_CODE]
        : otherCodes

    const { cart } = await sdk.store.cart.update(
      cartId,
      {
        metadata: {
          ...(existing.metadata || {}),
          payment_method: method,
        },
        promo_codes,
      },
      {
        fields:
          "*promotions,+discount_total,+discount_subtotal,+item_discount_total,+shipping_total,+total,+item_subtotal,*metadata",
      },
      headers
    )

    after(async () => {
      try {
        const cartCacheTag = await getCacheTag("carts")
        revalidateTag(cartCacheTag, { expire: 0 })
        const fulfillmentCacheTag = await getCacheTag("fulfillment")
        revalidateTag(fulfillmentCacheTag, { expire: 0 })
      } catch {
        // Best-effort; client already has the updated cart JSON.
      }
    })

    if (wantsDiscount) {
      const applied = (cart.promotions || []).some(
        (promotion) =>
          isBankTransferPromoCode(promotion.code)
      )
      if (!applied) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "The bank transfer discount could not be applied. Please try again.",
            cart,
          },
          { status: 400 }
        )
      }
    }

    return NextResponse.json({ ok: true, cart, method })
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Could not update the payment method."
    return NextResponse.json({ ok: false, error: message }, { status: 400 })
  }
}
