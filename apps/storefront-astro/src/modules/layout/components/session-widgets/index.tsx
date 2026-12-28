"use client"

import { useEffect, useState } from "react"

import { retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import { CART_UPDATED_EVENT } from "@lib/util/cart-events"
import type { HttpTypes } from "@medusajs/types"
import PendingCartNudge from "@modules/cart/components/pending-cart-nudge"
import CartMismatchBanner from "@modules/layout/components/cart-mismatch-banner"

/**
 * Visitor-specific bits of the page shell, loaded in the browser after the page
 * so the page HTML itself stays identical for every visitor (and cacheable).
 */
export default function SessionWidgets() {
  const [cart, setCart] = useState<HttpTypes.StoreCart | null>(null)
  const [customer, setCustomer] = useState<HttpTypes.StoreCustomer | null>(null)

  useEffect(() => {
    let alive = true
    retrieveCart()
      .then((value) => alive && setCart(value ?? null))
      .catch(() => {})
    retrieveCustomer()
      .then((value) => alive && setCustomer(value ?? null))
      .catch(() => {})

    const onUpdated = (event: Event) => {
      const next = (event as CustomEvent<{ cart?: HttpTypes.StoreCart | null }>).detail?.cart
      if (next?.id) {
        setCart(next)
      } else {
        retrieveCart()
          .then((value) => alive && setCart(value ?? null))
          .catch(() => {})
      }
    }
    window.addEventListener(CART_UPDATED_EVENT, onUpdated)
    return () => {
      alive = false
      window.removeEventListener(CART_UPDATED_EVENT, onUpdated)
    }
  }, [])

  return (
    <>
      {customer && cart ? <CartMismatchBanner customer={customer} cart={cart} /> : null}
      {cart ? <PendingCartNudge cart={cart} /> : null}
    </>
  )
}
