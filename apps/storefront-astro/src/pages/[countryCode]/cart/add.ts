import { storeCountry } from "@lib/store-config"
import { sdk } from "@lib/config"
import { getAuthHeaders, getCartId } from "@lib/data/cookies"
import { getRegion } from "@lib/data/regions"
import { activateCart, MAX_LINE_ITEM_QUANTITY } from "@lib/util/server-cart"
import type { HttpTypes } from "@medusajs/types"
import type { APIRoute } from "astro"
import isEqual from "lodash/isEqual.js"

const resolveVariantId = async (form: FormData, regionId: string) => {
  const productId = form.get("product_id")?.toString()
  const selectedOptions: Record<string, string> = {}
  form.forEach((value, key) => {
    const match = key.match(/^options\[(.+)\]$/)
    if (match) selectedOptions[match[1]] = value.toString()
  })
  if (!productId || Object.keys(selectedOptions).length === 0) {
    return form.get("variant_id")?.toString() || undefined
  }
  const { product } = await sdk.store.product.retrieve(productId, {
    region_id: regionId,
    fields: "id,*variants,*variants.options",
  })
  return product.variants?.find((variant: HttpTypes.StoreProductVariant) =>
    isEqual(
      Object.fromEntries((variant.options ?? []).map((o) => [o.option_id, o.value])),
      selectedOptions
    )
  )?.id
}

const addLineItem = async (
  cartId: string | undefined,
  regionId: string,
  variantId: string,
  quantity: number,
  headers: Record<string, string>
) => {
  const id =
    cartId ??
    (await sdk.store.cart.create({ region_id: regionId }, {}, headers)).cart.id
  await sdk.store.cart.createLineItem(id, { variant_id: variantId, quantity }, {}, headers)
  return id
}

/** True when the stored cart can no longer take items (gone, completed, other region). */
const cartIsStale = async (
  cartId: string,
  regionId: string,
  headers: Record<string, string>
) => {
  try {
    const { cart } = await sdk.store.cart.retrieve(
      cartId,
      { fields: "id,region_id,completed_at" },
      headers
    )
    return Boolean((cart as { completed_at?: unknown }).completed_at) || cart.region_id !== regionId
  } catch {
    return true
  }
}

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Could not add item to cart"

const text = (body: string, status: number) =>
  new Response(body, { status, headers: { "Cache-Control": "no-store" } })

/** No-JavaScript add-to-cart: the product page form posts here. */
export const POST: APIRoute = async ({ params, request, locals, redirect }) => {
  const countryCode = params.countryCode ?? storeCountry()
  const region = await getRegion(countryCode).catch(() => undefined)
  if (!region) return text("Store is temporarily unavailable", 503)

  const form = await request.formData()
  const quantity = Math.min(
    Math.max(parseInt(form.get("quantity")?.toString() ?? "1", 10) || 1, 1),
    MAX_LINE_ITEM_QUANTITY
  )

  let variantId: string | undefined
  try {
    variantId = await resolveVariantId(form, region.id)
  } catch {
    return text("Product not found", 404)
  }
  if (!variantId) return text("Select a valid product variant", 400)

  const existingCartId = await getCartId()
  const headers = ((await getAuthHeaders()) ?? {}) as Record<string, string>
  let cartId: string
  try {
    cartId = await addLineItem(existingCartId, region.id, variantId, quantity, headers)
  } catch (error) {
    // Start a new cart only when the stored one is gone, completed or in
    // another region. Other errors (stock, validation) must not drop the
    // shopper's existing items.
    if (!existingCartId || !(await cartIsStale(existingCartId, region.id, headers))) {
      return text(errorMessage(error), 400)
    }
    try {
      cartId = await addLineItem(undefined, region.id, variantId, quantity, headers)
    } catch (retryError) {
      return text(errorMessage(retryError), 400)
    }
  }
  await activateCart(cartId)
  const prefix = locals.locale === "ur" ? `/${countryCode}/ur` : `/${countryCode}`
  return redirect(`${prefix}/cart`, 303)
}
