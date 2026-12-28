import { HttpTypes } from "@medusajs/types"
import { storeLocale, storeSettings } from "@lib/store-config"
import { canonicalizePostexTrackingUrl } from "./postex-tracking"

export type StorefrontOrderStatus =
  | "Canceled"
  | "Refunded"
  | "Shipped"
  | "Processing"

export function storefrontOrderStatus(
  order: HttpTypes.StoreOrder | null | undefined
): StorefrontOrderStatus {
  if (!order) {
    return "Processing"
  }
  if (order.status === "canceled") {
    return "Canceled"
  }
  const refunded = order.payment_collections?.some(
    (c) => (c as { status?: string }).status === "refunded"
  )
  if (refunded) {
    return "Refunded"
  }
  const fulfillments = (order as { fulfillments?: Array<{
    shipped_at?: string | Date | null
    canceled_at?: string | Date | null
  }> }).fulfillments
  const shipped = fulfillments?.some(
    (f) => f.shipped_at && !f.canceled_at
  )
  if (shipped || order.fulfillment_status === "shipped" || order.fulfillment_status === "delivered") {
    return "Shipped"
  }
  return "Processing"
}

export type OrderTrackingLabel = {
  tracking_number: string
  tracking_url?: string | null
  /** PostEx courier status when known (e.g. Booked, In Transit). */
  courier_status?: string | null
  /** Courier name when the parcel went with someone other than PostEx. */
  courier?: string | null
}

/** Another courier's details, saved in Admin when the parcel didn't go with PostEx. */
export function orderCustomCourier(
  order: HttpTypes.StoreOrder | null | undefined
): { name: string; tracking_number: string; tracking_url: string | null } | null {
  const raw = order?.metadata?.store_courier
  if (!raw || typeof raw !== "object") return null
  const c = raw as Record<string, unknown>
  const name = typeof c.name === "string" ? c.name.trim() : ""
  const tn = typeof c.tracking_number === "string" ? c.tracking_number.trim() : ""
  if (!name || !tn) return null
  const url = typeof c.tracking_url === "string" && /^https?:\/\//i.test(c.tracking_url) ? c.tracking_url : null
  return { name, tracking_number: tn, tracking_url: url }
}

function postexMeta(order: HttpTypes.StoreOrder | null | undefined) {
  const raw = order?.metadata?.postex
  if (!raw || typeof raw !== "object") {
    return null
  }
  return raw as Record<string, unknown>
}

/** Latest PostEx status string from order metadata, if any. */
export function orderPostexStatus(
  order: HttpTypes.StoreOrder | null | undefined
): string | null {
  const postex = postexMeta(order)
  if (!postex || postex.canceled_at) {
    return null
  }
  const status =
    (typeof postex.last_webhook_status === "string" &&
      postex.last_webhook_status) ||
    (typeof postex.status === "string" && postex.status) ||
    null
  return status?.trim() || null
}

export function orderTrackingLabels(
  order: HttpTypes.StoreOrder | null | undefined
): OrderTrackingLabel[] {
  const out: OrderTrackingLabel[] = []
  const seen = new Set<string>()

  const custom = orderCustomCourier(order)
  if (custom) {
    seen.add(custom.tracking_number)
    out.push({
      tracking_number: custom.tracking_number,
      tracking_url: custom.tracking_url,
      courier: custom.name,
    })
  }

  const fulfillments = (
    order as {
      fulfillments?: Array<{
        labels?: Array<{
          tracking_number?: string | null
          tracking_url?: string | null
        }> | null
        canceled_at?: string | Date | null
      }>
    }
  )?.fulfillments

  for (const f of fulfillments || []) {
    if (f.canceled_at) continue
    for (const label of f.labels || []) {
      const tn = label.tracking_number?.trim()
      if (!tn || seen.has(tn)) continue
      seen.add(tn)
      out.push({
        tracking_number: tn,
        tracking_url: canonicalizePostexTrackingUrl(tn, label.tracking_url),
      })
    }
  }

  const postex = custom ? null : postexMeta(order)
  if (postex && !postex.canceled_at) {
    const tn =
      (typeof postex.tracking_number === "string" &&
        postex.tracking_number.trim()) ||
      ""
    if (tn && !seen.has(tn)) {
      seen.add(tn)
      out.push({
        tracking_number: tn,
        tracking_url: canonicalizePostexTrackingUrl(
          tn,
          typeof postex.tracking_url === "string" ? postex.tracking_url : null
        ),
        courier_status: orderPostexStatus(order),
      })
    } else if (tn) {
      const existing = out.find((item) => item.tracking_number === tn)
      if (existing && !existing.courier_status) {
        existing.courier_status = orderPostexStatus(order)
      }
      if (existing && !existing.tracking_url) {
        existing.tracking_url = canonicalizePostexTrackingUrl(
          tn,
          typeof postex.tracking_url === "string" ? postex.tracking_url : null
        )
      }
    }
  }

  return out
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) {
    return "—"
  }
  try {
    return new Intl.DateTimeFormat(storeLocale(), {
      timeZone: storeSettings().locale.timezone,
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value))
  } catch {
    return String(value)
  }
}
