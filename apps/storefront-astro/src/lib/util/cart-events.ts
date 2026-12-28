import type { HttpTypes } from "@medusajs/types"

export const CART_UPDATED_EVENT = "medusa:cart-updated"
export const CART_PENDING_EVENT = "medusa:cart-pending"

/** Lets client-loaded cart UI refresh after a mutation without a full RSC reload. */
export const notifyCartUpdated = (cart?: HttpTypes.StoreCart | null) => {
  window.dispatchEvent(
    new CustomEvent(CART_UPDATED_EVENT, { detail: { cart } })
  )
}

/** Header cart can show a pending spinner while add-to-cart is in flight. */
export const notifyCartPending = (pending: boolean) => {
  window.dispatchEvent(
    new CustomEvent(CART_PENDING_EVENT, { detail: { pending } })
  )
}
