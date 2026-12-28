import { sdk } from "@lib/config"
import { getAuthHeaders, getCartId, getCacheTag } from "@lib/data/cookies"
import {
  BANK_TRANSFER_PROMO_CLIENT_MESSAGE,
  BANK_TRANSFER_PROMO_CODE,
  bankTransferDiscountPercent,
  isBankTransferPromoCode,
} from "@lib/util/bank-transfer"
import { revalidateTag } from "@lib/server/cache"
import { after } from "@lib/server/cache"
import { NextResponse, type NextRequest } from "@lib/server/next-server"


/**
 * Browser-callable promotions apply (N-16). Avoids slow server-action hop.
 * Defer expire:0 revalidate so the JSON response returns immediately.
 * The bank-transfer code is not client-enterable — it is applied only via payment-method.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { codes?: string[] }
    const submitted = (body.codes || [])
      .map((c) => String(c || "").trim().toUpperCase())
      .filter(Boolean)
    const cartId = await getCartId()
    if (!cartId) {
      return NextResponse.json({ ok: false, error: "No cart found." }, { status: 400 })
    }

    const headers = {
      ...(await getAuthHeaders()),
    }

    const { cart: existing } = await sdk.store.cart.retrieve(
      cartId,
      { fields: "id,*metadata,*promotions" },
      headers
    )
    const paymentMethod =
      existing?.metadata &&
      typeof existing.metadata === "object" &&
      "payment_method" in existing.metadata
        ? String((existing.metadata as Record<string, unknown>).payment_method)
        : ""
    const isBankCart = paymentMethod === "bank_transfer"
    const enteredBankCode = submitted.some((code) => isBankTransferPromoCode(code))
    if (enteredBankCode && !isBankCart) {
      return NextResponse.json(
        { ok: false, error: BANK_TRANSFER_PROMO_CLIENT_MESSAGE },
        { status: 400 }
      )
    }

    const codes = submitted.filter((code) => !isBankTransferPromoCode(code))
    if (isBankCart && bankTransferDiscountPercent() > 0) {
      codes.push(BANK_TRANSFER_PROMO_CODE)
    }

    const { cart } = await sdk.store.cart.update(
      cartId,
      { promo_codes: codes },
      {
        fields:
          "*promotions,*promotions.application_method,+promotions.metadata,+discount_total,+discount_subtotal,+item_discount_total,+shipping_total,+total,+item_subtotal",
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

    const applied = (cart.promotions || [])
      .map((p) => p.code?.toUpperCase())
      .filter(Boolean) as string[]

    const missing = codes.filter(
      (c) => !applied.includes(c) && !isBankTransferPromoCode(c)
    )
    if (missing.length) {
      return NextResponse.json({
        ok: false,
        error: `This code can’t be used on this order: ${missing.join(", ")}`,
        cart,
      })
    }

    return NextResponse.json({ ok: true, cart })
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "This code can’t be applied."
    return NextResponse.json({ ok: false, error: message }, { status: 400 })
  }
}
