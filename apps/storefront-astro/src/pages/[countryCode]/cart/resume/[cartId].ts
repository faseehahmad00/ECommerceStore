import { storeCountry } from "@lib/store-config"
import { sdk } from "@lib/config"
import { activateCart } from "@lib/util/server-cart"
import type { APIRoute } from "astro"

const NO_STORE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }

/** UCP checkout `continue_url`: hands an agent-built cart to the buyer for payment. */
export const GET: APIRoute = async ({ params }) => {
  const countryCode = params.countryCode ?? storeCountry()
  const cartId = params.cartId ?? ""
  try {
    const { cart } = await sdk.store.cart.retrieve(cartId, {
      fields: "id,completed_at,metadata",
    })
    if (cart.completed_at || cart.metadata?.ucp_canceled === true) {
      throw new Error("Cart is no longer open")
    }
  } catch {
    return new Response("This cart link has expired", { status: 410, headers: NO_STORE })
  }
  await activateCart(cartId)
  return new Response(null, {
    status: 303,
    headers: { ...NO_STORE, Location: `/${countryCode}/checkout` },
  })
}
