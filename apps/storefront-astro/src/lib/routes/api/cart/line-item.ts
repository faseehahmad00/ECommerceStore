import { sdk } from "@lib/config"
import { getAuthHeaders, getCacheTag, getCartId, setCartId } from "@lib/data/cookies"
import { getRegion } from "@lib/data/regions"
import { storeCountry } from "@lib/store-config"
import { MAX_LINE_ITEM_QUANTITY } from "@lib/util/server-cart"
import { revalidateTag } from "@lib/server/cache"
import { cookies } from "@lib/server/headers"
import { after } from "@lib/server/cache"
import { NextResponse, type NextRequest } from "@lib/server/next-server"


const CART_FIELDS =
  "*items, *region, *items.product, *items.variant, *items.thumbnail, *items.metadata, *items.tax_lines, +items.total, +items.subtotal, +items.original_total, +items.original_subtotal, +items.unit_price, *promotions, *promotions.application_method, +promotions.metadata, +shipping_methods.name, *shipping_methods.tax_lines, +discount_total, +discount_subtotal, +item_discount_total, +item_subtotal, +shipping_total, +shipping_subtotal, +tax_total, +total"

function isUnusableCartError(err: unknown) {
  if (!err || typeof err !== "object") {
    return false
  }
  const rec = err as { status?: number; message?: string }
  if (rec.status === 404) {
    return true
  }
  const message = String(rec.message || "").toLowerCase()
  // "Already completed": the buyer left before the confirmation page opened.
  return (
    message.includes("cart") &&
    (message.includes("not found") || message.includes("already completed"))
  )
}

function parseQuantity(value: unknown) {
  const n = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(n)) {
    return 1
  }
  return Math.min(Math.max(1, Math.floor(n)), MAX_LINE_ITEM_QUANTITY)
}

function revalidateCartInBackground() {
  after(async () => {
    try {
      const cartCacheTag = await getCacheTag("carts")
      if (cartCacheTag) {
        revalidateTag(cartCacheTag, { expire: 0 })
      }
      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      if (fulfillmentCacheTag) {
        revalidateTag(fulfillmentCacheTag, { expire: 0 })
      }
    } catch {
      // Client already has the updated cart JSON.
    }
  })
}

/**
 * Fast add-to-cart for the browser. Avoids the Next.js server-action hop that
 * re-renders the product page and awaited expire:0 revalidateTag.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      variant_id?: string
      quantity?: number
      country_code?: string
    }
    const variantId = String(body.variant_id || "").trim()
    if (!variantId) {
      return NextResponse.json(
        { ok: false, error: "Select a product variant." },
        { status: 400 }
      )
    }
    const quantity = parseQuantity(body.quantity)
    const countryCode = String(body.country_code || storeCountry()).toLowerCase()
    const region = await getRegion(countryCode)
    if (!region) {
      return NextResponse.json(
        { ok: false, error: "Could not add to cart." },
        { status: 400 }
      )
    }

    const headers = { ...(await getAuthHeaders()) }
    let cartId = await getCartId()

    const add = (id: string) =>
      sdk.store.cart.createLineItem(
        id,
        { variant_id: variantId, quantity },
        { fields: CART_FIELDS },
        headers
      )

    let cart
    if (cartId) {
      try {
        ;({ cart } = await add(cartId))
      } catch (err) {
        if (!isUnusableCartError(err)) {
          throw err
        }
        cartId = undefined
      }
    }

    if (!cart) {
      const locale = (await cookies()).get("_medusa_locale")?.value
      const created = await sdk.store.cart.create(
        { region_id: region.id, locale: locale || undefined },
        { fields: "id" },
        headers
      )
      cartId = created.cart.id
      await setCartId(cartId)
      ;({ cart } = await add(cartId))
    }

    revalidateCartInBackground()
    return NextResponse.json({ ok: true, cart })
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Could not add to cart. Try again."
    return NextResponse.json({ ok: false, error: message }, { status: 400 })
  }
}
