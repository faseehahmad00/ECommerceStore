"use server"

import { guestEmail } from "@lib/util/guest-email"
import { secureCookies } from "@lib/util/env"
import { sdk } from "@lib/config"
import medusaError from "@lib/util/medusa-error"
import { normalizePhone, PHONE_ERROR } from "@lib/util/phone"
import { storeCountry } from "@lib/store-config"
import { HttpTypes } from "@medusajs/types"
import { revalidateTag } from "@lib/server/cache"
import { after } from "@lib/server/cache"
import { redirect } from "@lib/router/navigation"
import { rethrowSignals } from "@lib/router/signals"
import {
  isPlaceOrderSuccess,
  type CheckoutState,
  type PlaceOrderSuccess,
} from "@lib/util/place-order-result"
import {
  getAuthHeaders,
  getCacheOptions,
  getCacheTag,
  getCartId,
  removeCartId,
  setCartId,
} from "./cookies"
import { getRegion } from "./regions"
import { getLocale } from "./locale-actions"

// Keep non-async — "use server" files may only export async functions.
const DEFAULT_CART_FIELDS =
  "*items, *region, *items.product, *items.variant, *items.thumbnail, *items.metadata, *items.tax_lines, +items.total, +items.subtotal, +items.original_total, +items.original_subtotal, +items.unit_price, *promotions, *promotions.application_method, +promotions.metadata, +shipping_methods.name, *shipping_methods.tax_lines, +discount_total, +discount_subtotal, +item_discount_total, +item_subtotal, +shipping_total, +shipping_subtotal, +tax_total, +total"

/**
 * Retrieves a cart by its ID. If no ID is provided, it will use the cart ID from the cookies.
 * @param cartId - optional - The ID of the cart to retrieve.
 * @returns The cart object if found, or null if not found.
 */
export async function retrieveCart(
  cartId?: string,
  fields?: string,
  options?: { cache?: RequestCache }
) {
  const id = cartId || (await getCartId())
  fields ??= DEFAULT_CART_FIELDS

  if (!id) {
    return null
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const cache = options?.cache ?? "force-cache"
  const next =
    cache === "no-store"
      ? undefined
      : {
          ...(await getCacheOptions("carts")),
        }

  return await sdk.client
    .fetch<HttpTypes.StoreCartResponse>(`/store/carts/${id}`, {
      method: "GET",
      query: {
        fields: `${fields},+completed_at`,
      },
      headers,
      ...(next ? { next } : {}),
      cache,
    })
    .then(({ cart }): HttpTypes.StoreCart | null =>
      // The buyer left before the confirmation page opened: the order exists, so
      // the cart in their cookie is used up and the next item starts a new one.
      !cartId && "completed_at" in cart && cart.completed_at ? null : cart
    )
    .catch(() => null)
}

/**
 * Force-refresh cart tax lines from the region's tax rates (e.g. 4% COD Tax).
 * Needed for carts created before a rate existed, and as a safety net before
 * place-order — completeCart copies existing tax lines and does not recalculate.
 */
export async function ensureCartTaxes(
  cartId?: string,
  options?: {
    revalidate?: "await" | "after" | "skip"
    fields?: string
  }
) {
  const id = cartId || (await getCartId())
  if (!id) {
    return null
  }

  const headers = {
    ...(await getAuthHeaders()),
  }
  const revalidate = options?.revalidate ?? "await"
  const fields = options?.fields ?? DEFAULT_CART_FIELDS

  const preview = await retrieveCart(cartId, "id,*shipping_address", {
    cache: "no-store",
  })
  if (!preview) {
    return null
  }
  if (!preview.shipping_address?.country_code) {
    return retrieveCart(cartId, fields, { cache: "no-store" })
  }

  try {
    const { cart } = await sdk.client.fetch<{ cart: HttpTypes.StoreCart }>(
      `/store/carts/${id}/taxes`,
      {
        method: "POST",
        headers,
        query: { fields },
        cache: "no-store",
      }
    )
    if (revalidate !== "skip") {
      await revalidateCartTags(revalidate)
    }
    return cart
  } catch {
    return retrieveCart(cartId, fields, { cache: "no-store" })
  }
}

async function revalidateCartTags(mode: "await" | "after" = "await") {
  const cartCacheTag = await getCacheTag("carts")
  const fulfillmentCacheTag = await getCacheTag("fulfillment")
  const run = () => {
    revalidateTag(cartCacheTag, { expire: 0 })
    revalidateTag(fulfillmentCacheTag, { expire: 0 })
  }
  if (mode === "after") {
    after(run)
    return
  }
  run()
}

export async function getOrSetCart(countryCode: string) {
  const region = await getRegion(countryCode)

  if (!region) {
    throw new Error(`Region not found for country code: ${countryCode}`)
  }

  let cart = await retrieveCart(undefined, "id,region_id")

  const headers = {
    ...(await getAuthHeaders()),
  }

  if (!cart) {
    const locale = await getLocale()
    const cartResp = await sdk.store.cart.create(
      { region_id: region.id, locale: locale || undefined },
      {},
      headers
    )
    cart = cartResp.cart

    await setCartId(cart.id)

    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  if (cart && cart?.region_id !== region.id) {
    await sdk.store.cart.update(cart.id, { region_id: region.id }, {}, headers)
    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  return cart
}

export async function updateCart(
  data: HttpTypes.StoreUpdateCart,
  options?: { revalidate?: "await" | "after" | "skip" }
) {
  const cartId = await getCartId()

  if (!cartId) {
    throw new Error("No existing cart found, please create one before updating")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const revalidate = options?.revalidate ?? "await"

  return sdk.store.cart
    .update(cartId, data, {}, headers)
    .then(async ({ cart }: { cart: HttpTypes.StoreCart }) => {
      if (revalidate !== "skip") {
        await revalidateCartTags(revalidate)
      }
      return cart
    })
    .catch(medusaError)
}

export async function addToCart({
  variantId,
  quantity,
  countryCode,
}: {
  variantId: string
  quantity: number
  countryCode: string
}) {
  if (!variantId) {
    throw new Error("Missing variant ID when adding to cart")
  }

  const cart = await getOrSetCart(countryCode)

  if (!cart) {
    throw new Error("Error retrieving or creating cart")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.cart
    .createLineItem(
      cart.id,
      {
        variant_id: variantId,
        quantity,
      },
      {},
      headers
    )
    .catch(medusaError)

  // Do not await expire:0 revalidateTag — it can hang and the JS add-to-cart
  // path uses /api/cart/line-item which returns the cart immediately.
  after(async () => {
    try {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })
      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })
    } catch {
      // Best-effort.
    }
  })
}

export async function updateLineItem({
  lineId,
  quantity,
}: {
  lineId: string
  quantity: number
}) {
  if (!lineId) {
    throw new Error("Missing lineItem ID when updating line item")
  }

  const cartId = await getCartId()

  if (!cartId) {
    throw new Error("Missing cart ID when updating line item")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.cart
    .updateLineItem(cartId, lineId, { quantity }, {}, headers)
    .then(async () => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })

      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })
    })
    .catch(medusaError)
}

export async function deleteLineItem(lineId: string) {
  if (!lineId) {
    throw new Error("Missing lineItem ID when deleting line item")
  }

  const cartId = await getCartId()

  if (!cartId) {
    throw new Error("Missing cart ID when deleting line item")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.cart
    .deleteLineItem(cartId, lineId, {}, headers)
    .then(async () => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })

      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })
    })
    .catch(medusaError)
}

export async function setShippingMethod({
  cartId,
  shippingMethodId,
  revalidate = "await",
}: {
  cartId: string
  shippingMethodId: string
  revalidate?: "await" | "after" | "skip"
}) {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.cart
    .addShippingMethod(cartId, { option_id: shippingMethodId }, {}, headers)
    .then(async () => {
      if (revalidate === "skip") {
        return
      }
      if (revalidate === "after") {
        after(async () => {
          const cartCacheTag = await getCacheTag("carts")
          revalidateTag(cartCacheTag, { expire: 0 })
        })
        return
      }
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })
    })
    .catch(medusaError)
}

export type CheckoutShippingOption = {
  id: string
  name: string
  /** Null when the price is only known after the method is chosen. */
  amount: number | null
}
export type CheckoutShipping = {
  options: CheckoutShippingOption[]
  selected: string | null
}
export type CheckoutAddress = {
  full_name: string
  phone: string
  address_1: string
  address_2: string
  city: string
  province: string
  postal_code: string
  country_code: string
}

function toCartAddress(address: CheckoutAddress) {
  const { first_name, last_name } = splitFullName(address.full_name)
  return {
    first_name,
    last_name,
    address_1: address.address_1.trim(),
    address_2: address.address_2.trim(),
    company: "",
    city: address.city.trim(),
    province: address.province.trim(),
    postal_code: address.postal_code.trim(),
    country_code: (address.country_code || storeCountry()).toLowerCase(),
    // Half-typed numbers are refused by the backend; the order step checks it.
    phone: normalizePhone(address.phone) ?? "",
  }
}

/** Delivery methods for the cart's address, cheapest first. */
async function availableShipping(): Promise<CheckoutShippingOption[]> {
  const { shipping_options } = await listCartOptions()
  return (shipping_options ?? [])
    .filter((option) => !option.insufficient_inventory)
    .map((option) => ({
      id: option.id,
      name: option.name,
      amount: typeof option.amount === "number" ? option.amount : null,
    }))
    .sort((a, b) => (a.amount ?? Infinity) - (b.amount ?? Infinity))
}

/**
 * Saves the delivery address and returns the methods that serve it. Keeps the
 * method already on the cart when it still applies, else takes the cheapest.
 */
export async function saveCheckoutAddress(address: CheckoutAddress): Promise<CheckoutShipping> {
  const cartId = await getCartId()
  if (!cartId) {
    throw new Error("No cart found.")
  }
  const next = toCartAddress(address)
  await updateCart({ shipping_address: next, billing_address: next })
  const [options, cart] = await Promise.all([
    availableShipping(),
    retrieveCart(cartId, "id,*shipping_methods", { cache: "no-store" }),
  ])
  const current = cart?.shipping_methods?.[0]?.shipping_option_id
  const selected = options.find((option) => option.id === current) ?? options[0]
  if (selected) {
    await setShippingMethod({ cartId, shippingMethodId: selected.id })
    await ensureCartTaxes(cartId)
  }
  return { options, selected: selected?.id ?? null }
}

/** The customer picked another delivery method. */
export async function selectCheckoutShipping(optionId: string): Promise<CheckoutShipping> {
  const cartId = await getCartId()
  if (!cartId) {
    throw new Error("No cart found.")
  }
  const options = await availableShipping()
  if (!options.some((option) => option.id === optionId)) {
    throw new Error("Please choose a delivery method.")
  }
  await setShippingMethod({ cartId, shippingMethodId: optionId })
  await ensureCartTaxes(cartId)
  return { options, selected: optionId }
}

export async function initiatePaymentSession(
  cart: HttpTypes.StoreCart,
  data: HttpTypes.StoreInitializePaymentSession,
  options?: { revalidate?: "await" | "after" | "skip" }
) {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const revalidate = options?.revalidate ?? "await"

  return sdk.store.payment
    .initiatePaymentSession(cart, data, {}, headers)
    .then(async (resp) => {
      if (revalidate === "skip") {
        return resp
      }
      if (revalidate === "after") {
        after(async () => {
          const cartCacheTag = await getCacheTag("carts")
          revalidateTag(cartCacheTag, { expire: 0 })
        })
        return resp
      }
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })
      return resp
    })
    .catch(medusaError)
}

// TODO: Pass a POJO instead of a form entity here
export async function setAddresses(currentState: unknown, formData: FormData) {
  try {
    if (!formData) {
      throw new Error("No form data found when setting addresses")
    }
    const cartId = await getCartId()
    if (!cartId) {
      throw new Error("No existing cart found when setting addresses")
    }

    const data = {
      shipping_address: {
        first_name: formData.get("shipping_address.first_name"),
        last_name: formData.get("shipping_address.last_name"),
        address_1: formData.get("shipping_address.address_1"),
        address_2: "",
        company: formData.get("shipping_address.company"),
        postal_code: formData.get("shipping_address.postal_code"),
        city: formData.get("shipping_address.city"),
        country_code: formData.get("shipping_address.country_code"),
        province: formData.get("shipping_address.province"),
        phone: formData.get("shipping_address.phone"),
      },
      email: formData.get("email"),
    } as any

    const sameAsBilling = formData.get("same_as_billing")
    if (sameAsBilling === "on") data.billing_address = data.shipping_address

    if (sameAsBilling !== "on")
      data.billing_address = {
        first_name: formData.get("billing_address.first_name"),
        last_name: formData.get("billing_address.last_name"),
        address_1: formData.get("billing_address.address_1"),
        address_2: "",
        company: formData.get("billing_address.company"),
        postal_code: formData.get("billing_address.postal_code"),
        city: formData.get("billing_address.city"),
        country_code: formData.get("billing_address.country_code"),
        province: formData.get("billing_address.province"),
        phone: formData.get("billing_address.phone"),
      }
    await updateCart(data)
  } catch (e: unknown) {
    return e instanceof Error ? e.message : "Could not save address."
  }

  redirect(
    `/${formData.get("shipping_address.country_code")}/checkout?step=delivery`
  )
}

function splitFullName(fullName: string): { first_name: string; last_name: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return { first_name: "", last_name: "-" }
  }
  if (parts.length === 1) {
    return { first_name: parts[0], last_name: "-" }
  }
  return {
    first_name: parts[0],
    last_name: parts.slice(1).join(" "),
  }
}

/**
 * Single-form checkout: save the address, delivery and payment method, then
 * place the order. On success redirects to the confirmation page (avoids a
 * race with the then empty cart).
 */
export async function completeCheckout(
  _currentState: CheckoutState,
  formData: FormData
): Promise<CheckoutState> {
  try {
    const cartId = await getCartId()
    if (!cartId) {
      throw new Error("No cart found.")
    }

    const read = (name: string) => String(formData.get(name) || "").trim()
    const email = read("email")
    const notes = read("notes")
    const shippingOptionId = read("shipping_option_id")
    const paymentMethod = read("payment_method")
    const phone = normalizePhone(read("phone"))

    if (!read("full_name")) {
      throw new Error("Please enter your full name.")
    }
    if (!phone) {
      throw new Error(PHONE_ERROR)
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please enter a valid email address.")
    }
    if (!read("address_1")) {
      throw new Error("Please enter your delivery address.")
    }
    if (!read("city")) {
      throw new Error("Please enter your city.")
    }
    if (!shippingOptionId) {
      throw new Error("Please choose a delivery method.")
    }
    const {
      BANK_TRANSFER_PROMO_CODE,
      bankTransferDiscountPercent,
      bankTransferEnabled,
      cashOnDeliveryEnabled,
      isBankTransferPromoCode,
    } = await import("@lib/util/bank-transfer")
    const isBank = paymentMethod === "bank_transfer"
    if (isBank ? !bankTransferEnabled() : paymentMethod !== "cod" || !cashOnDeliveryEnabled()) {
      throw new Error("Payment is not available right now. Please try again.")
    }

    const address = {
      ...toCartAddress({
        full_name: read("full_name"),
        phone,
        address_1: read("address_1"),
        address_2: read("address_2"),
        city: read("city"),
        province: read("province"),
        postal_code: read("postal_code"),
        country_code: read("country_code"),
      }),
      phone,
    }

    // Hot path: skip awaiting expire:0 revalidateTag (can hang under load).
    // Fresh reads use no-store; placeOrder after() handles cart/order tags.
    const existingCart = await retrieveCart(
      cartId,
      "id,*metadata,*shipping_address",
      { cache: "no-store" }
    )

    await updateCart(
      {
        shipping_address: address,
        billing_address: address,
        // Medusa needs an email on every order; no mail is sent to this one.
        email: email || guestEmail(phone),
        metadata: {
          ...(existingCart?.metadata || {}),
          notes: notes || null,
          payment_method: paymentMethod,
        },
      },
      { revalidate: "skip" }
    )

    const options = await availableShipping()
    if (!options.some((option) => option.id === shippingOptionId)) {
      throw new Error("Please choose a delivery method.")
    }
    await setShippingMethod({
      cartId,
      shippingMethodId: shippingOptionId,
      revalidate: "skip",
    })

    // Enforce the bank-transfer promo only for bank transfer (add or strip before place order).
    const promoCart = await retrieveCart(
      cartId,
      "id,*promotions",
      { cache: "no-store" }
    )
    const otherCodes = (promoCart?.promotions || [])
      .map((p) => p.code?.trim().toUpperCase())
      .filter((c): c is string => Boolean(c) && !isBankTransferPromoCode(c))
    const wantsDiscount = isBank && bankTransferDiscountPercent() > 0
    const nextPromoCodes =
      wantsDiscount
        ? [...otherCodes, BANK_TRANSFER_PROMO_CODE]
        : otherCodes

    const headersForPromo = { ...(await getAuthHeaders()) }
    await sdk.store.cart.update(
      cartId,
      { promo_codes: nextPromoCodes },
      {},
      headersForPromo
    )

    // Recalculate tax lines after address/shipping so payment and order include tax.
    const cart = await ensureCartTaxes(cartId, {
      revalidate: "skip",
      fields:
        "*items,*items.tax_lines,*region,*shipping_address,*billing_address,*shipping_methods,*shipping_methods.tax_lines,email,*payment_collection,*payment_collection.payment_sessions,*promotions,+tax_total,+total,+item_subtotal,+shipping_total",
    })
    if (!cart) {
      throw new Error("Could not reload cart after saving delivery details.")
    }

    if (wantsDiscount) {
      const hasBankPromo = (cart.promotions || []).some(
        (p) =>
          isBankTransferPromoCode(p.code)
      )
      if (!hasBankPromo) {
        throw new Error(
          "The bank transfer discount could not be applied. Please try again."
        )
      }
    }

    const { listCartPaymentMethods } = await import("./payment")
    const paymentMethods = await listCartPaymentMethods(cart.region?.id ?? "")
    const manualProvider = paymentMethods?.find((method) =>
      method.id.startsWith("pp_system_default")
    )?.id

    if (!manualProvider) {
      throw new Error("Payment is not available right now. Please try again.")
    }

    await initiatePaymentSession(
      cart,
      {
        provider_id: manualProvider,
      },
      { revalidate: "skip" }
    )

    // Best-effort address save — do not block placeOrder on customer cache work.
    if (read("save_address") === "on") {
      const headers = { ...(await getAuthHeaders()) }
      if ("authorization" in headers) {
        after(async () => {
          try {
            await sdk.store.customer.createAddress(
              { ...address, is_default_shipping: true },
              {},
              headers
            )
            const customerCacheTag = await getCacheTag("customers")
            revalidateTag(customerCacheTag, { expire: 0 })
          } catch {
            // Address save is best-effort; do not block checkout.
          }
        })
      }
    }

    const result = await placeOrder(cartId)
    if (isPlaceOrderSuccess(result)) {
      const tokenQs = result.token
        ? `?token=${encodeURIComponent(result.token)}`
        : ""
      redirect(
        `/${result.countryCode}/order/${result.orderId}/confirmed${tokenQs}`
      )
    }
    return { error: "Could not place your order. Please try again." }
  } catch (e: unknown) {
    // The success redirect is thrown as a signal; let it through so the
    // shopper lands on the confirmation page instead of seeing "Redirect to …".
    rethrowSignals(e)
    const message =
      e instanceof Error ? e.message : "Could not place your order. Please try again."
    return { error: message }
  }
}

/**
 * Places an order then redirects to confirmation. Use from checkout UI so
 * clearing the cart cookie cannot re-render empty checkout before navigation.
 * Adyen / payment-return keep calling `placeOrder` and handle redirects themselves.
 */
export async function placeOrderAndRedirect(cartId?: string): Promise<void> {
  const result = await placeOrder(cartId)
  if (isPlaceOrderSuccess(result)) {
    const tokenQs = result.token
      ? `?token=${encodeURIComponent(result.token)}`
      : ""
    redirect(
      `/${result.countryCode}/order/${result.orderId}/confirmed${tokenQs}`
    )
  }
  throw new Error("Order could not be completed. Please try again.")
}

/**
 * Places an order for a cart. On success returns orderId/token for callers that
 * perform their own redirect (payment-return, Adyen). Checkout UI should use
 * `placeOrderAndRedirect` / `completeCheckout` instead.
 */
export async function placeOrder(
  cartId?: string
): Promise<PlaceOrderSuccess | HttpTypes.StoreCart> {
  const id = cartId || (await getCartId())

  if (!id) {
    throw new Error("No existing cart found when placing an order")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  // completeCart copies tax lines as-is — refresh so new rates apply.
  await ensureCartTaxes(id, { revalidate: "skip" })

  // Complete first; defer cache revalidation so the client can redirect
  // without waiting on heavy revalidateTag work under import load.
  const cartRes = await sdk.store.cart
    .complete(id, {}, headers)
    .catch(medusaError)

  if (cartRes?.type === "order") {
    const countryCode =
      cartRes.order.shipping_address?.country_code?.toLowerCase() || storeCountry()

    let confirmToken = ""
    try {
      const { mintOrderConfirmToken } = await import(
        "@lib/util/order-confirm-token"
      )
      confirmToken = mintOrderConfirmToken(cartRes.order.id)
    } catch {
      // Order already exists — still redirect without token; cookie/session may work.
      confirmToken = ""
    }

    try {
      const { cookies } = await import("@lib/server/headers")
      const jar = await cookies()
      jar.set(`_medusa_order_${cartRes.order.id}`, "1", {
        maxAge: 60 * 60 * 24 * 7,
        httpOnly: true,
        sameSite: "lax",
        secure: secureCookies(),
      })
      if (confirmToken) {
        jar.set(`_medusa_order_token_${cartRes.order.id}`, confirmToken, {
          maxAge: 60 * 60 * 24 * 7,
          httpOnly: true,
          sameSite: "lax",
          secure: secureCookies(),
        })
      }
    } catch {
      // Cookie write can fail outside a request context.
    }

    await removeCartId()

    after(async () => {
      try {
        const cartCacheTag = await getCacheTag("carts")
        revalidateTag(cartCacheTag, { expire: 0 })
        const orderCacheTag = await getCacheTag("orders")
        revalidateTag(orderCacheTag, { expire: 0 })
      } catch {
        // Best-effort; confirmation page uses no-store for the order.
      }
    })

    return {
      orderId: cartRes.order.id,
      token: confirmToken,
      countryCode,
    }
  }

  after(async () => {
    try {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })
    } catch {
      // ignore
    }
  })

  return cartRes.cart
}

/**
 * Updates the countrycode param and revalidates the regions cache
 * @param regionId
 * @param countryCode
 */
export async function updateRegion(countryCode: string, currentPath: string) {
  const cartId = await getCartId()
  const region = await getRegion(countryCode)

  if (!region) {
    throw new Error(`Region not found for country code: ${countryCode}`)
  }

  if (cartId) {
    await updateCart({ region_id: region.id })
    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  const regionCacheTag = await getCacheTag("regions")
  revalidateTag(regionCacheTag, { expire: 0 })

  const productsCacheTag = await getCacheTag("products")
  revalidateTag(productsCacheTag, { expire: 0 })

  redirect(`/${countryCode}${currentPath}`)
}

export async function listCartOptions() {
  const cartId = await getCartId()
  const headers = {
    ...(await getAuthHeaders()),
  }

  // Never cache: city changes must return the filtered option set (R-1).
  return await sdk.client.fetch<{
    shipping_options: HttpTypes.StoreCartShippingOption[]
  }>("/store/shipping-options", {
    query: { cart_id: cartId },
    headers,
    cache: "no-store",
  })
}
