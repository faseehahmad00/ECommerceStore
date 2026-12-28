import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { ensureOrdersStyle } from "../lib/orders/shared"

// Only the list and an order's own page: sub-pages such as /orders/:id/edit
// stay on the stock admin.
const ORDER_PATH = /^\/orders(?:\/(order_[A-Za-z0-9]+))?\/?$/

/**
 * The simplified Orders pages replace Medusa's stock ones: links from
 * search, customers or emails to /orders land on the new pages instead.
 * Add ?classic=1 to reach the stock page if ever needed.
 */
const OrdersRedirect = () => {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    ensureOrdersStyle()
  }, [])

  useEffect(() => {
    if (new URLSearchParams(location.search).has("classic")) {
      return
    }
    const match = location.pathname.match(ORDER_PATH)
    if (!match) {
      return
    }
    navigate(match[1] ? `/shop-orders/${match[1]}` : "/shop-orders", { replace: true })
  }, [location.pathname, location.search, navigate])

  return null
}

export const config = defineWidgetConfig({
  zone: "topbar",
})

export default OrdersRedirect
