/**
 * The four order statuses the shop works with: New, Shipped, Delivered and
 * Cancelled. Medusa's own fulfilment records are still kept up to date behind
 * the scenes (stock, shipped emails and review requests rely on them), but
 * nobody has to manage them by hand any more.
 *
 * An admin action stores its result in order.metadata.store_status. Orders that
 * predate that are read from their fulfilments and PostEx booking, so every
 * order has a status without a backfill.
 */
export const ORDER_STATUSES = ["new", "shipped", "delivered", "cancelled"] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value)
}

const LIVE_FULFILLMENT = (alias: string, condition: string) => `EXISTS (
  SELECT 1 FROM order_fulfillment ofl
  JOIN fulfillment f ON f.id = ofl.fulfillment_id
  WHERE ofl.order_id = ${alias}.id AND ofl.deleted_at IS NULL
    AND f.deleted_at IS NULL AND f.canceled_at IS NULL AND ${condition}
)`

const POSTEX = (alias: string, condition: string) => `EXISTS (
  SELECT 1 FROM postex_shipment p
  WHERE p.order_id = ${alias}.id AND p.deleted_at IS NULL AND p.canceled_at IS NULL
    AND ${condition}
)`

/**
 * SQL for an order's status. With courier: false, only what this shop has
 * recorded (its own actions and Medusa's fulfilments) counts, not the PostEx
 * booking; actions use that so booking a parcel still ships the order
 * properly (fulfilment, shipped email).
 * It contains no "?" so knex never mistakes part
 * of it for a binding.
 */
export function orderStatusSql(
  alias = "o",
  { courier = true }: { courier?: boolean } = {}
): string {
  const meta = `${alias}.metadata->>'store_status'`
  const postexDelivered = POSTEX(
    alias,
    "(p.status_code = '0005' OR lower(coalesce(p.status, '')) LIKE '%delivered%')"
  )
  const postexActive = POSTEX(
    alias,
    `NOT (coalesce(p.status_code, '') = '0002' OR lower(coalesce(p.status, '')) SIMILAR TO '%(cancel|un-assigned|unassigned)%')`
  )
  return `(CASE
    WHEN ${alias}.canceled_at IS NOT NULL OR ${alias}.status = 'canceled' OR ${meta} = 'cancelled' THEN 'cancelled'
    WHEN ${meta} = 'delivered'
      OR ${LIVE_FULFILLMENT(alias, "f.delivered_at IS NOT NULL")}
      ${courier ? `OR ${postexDelivered}` : ""} THEN 'delivered'
    WHEN ${meta} = 'shipped'
      OR ${LIVE_FULFILLMENT(alias, "f.shipped_at IS NOT NULL")}
      ${courier ? `OR ${postexActive}` : ""} THEN 'shipped'
    ELSE 'new' END)`
}

/** Statuses each status may move to from the order page. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  new: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
}
