import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils"
import {
  cancelOrderFulfillmentWorkflow,
  cancelOrderWorkflow,
  markOrderFulfillmentAsDeliveredWorkflow,
} from "@medusajs/medusa/core-flows"
import type { MedusaContainer } from "@medusajs/framework/types"
import { POSTEX_MODULE } from "../modules/postex"
import type PostexModuleService from "../modules/postex/service"
import { cancelPostexShipmentWorkflow } from "../workflows/postex/cancel-postex-shipment"
import { shipPostexOrderWorkflow } from "../workflows/postex/ship-postex-order"
import { NEXT_STATUSES, orderStatusSql, type OrderStatus } from "./order-status"

type Fulfillment = {
  id: string
  canceled_at?: string | Date | null
  shipped_at?: string | Date | null
  delivered_at?: string | Date | null
}

type Knex = {
  raw: (sql: string, bindings?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
}

export type StatusChangeResult = {
  status: OrderStatus
  warnings: string[]
}

function message(error: unknown): string {
  return error instanceof Error
    ? error.message
    : String((error as { message?: unknown })?.message ?? error)
}

/** The status shown to the admin, including what PostEx reports. */
export async function currentOrderStatus(
  container: MedusaContainer,
  orderId: string,
  { courier = true }: { courier?: boolean } = {}
): Promise<OrderStatus> {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION) as Knex
  const { rows } = await pg.raw(
    `SELECT ${orderStatusSql("o", { courier })} AS status FROM "order" o WHERE o.id = ? AND o.deleted_at IS NULL`,
    [orderId]
  )
  if (!rows[0]) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Order not found")
  }
  return rows[0].status as OrderStatus
}

type OrderChangeModule = {
  listOrderChanges: (
    filters: Record<string, unknown>,
    config?: { relations?: string[]; select?: string[] }
  ) => Promise<
    { id: string; change_type?: string | null; actions?: { id: string }[] | null }[]
  >
  cancelOrderChange: (ids: string[]) => Promise<void>
}

/**
 * Medusa lets an order have only one open change at a time, and shipping,
 * delivering and cancelling each need one. An order edit that was opened in
 * the order page and then left (or opened twice by a double click) stays
 * open and blocks them with "already has an existing active order change".
 * Empty open edits are thrown away here; an edit with unsaved changes is
 * left alone, and the admin is told to finish or cancel it.
 */
export async function clearAbandonedOrderEdits(container: MedusaContainer, orderId: string) {
  const orderModule = container.resolve(Modules.ORDER) as unknown as OrderChangeModule
  const open = await orderModule.listOrderChanges(
    { order_id: orderId, status: ["pending", "requested"] },
    { relations: ["actions"] }
  )
  if (!open.length) {
    return
  }
  const busy = open.filter((c) => c.change_type !== "edit" || (c.actions?.length ?? 0) > 0)
  const empty = open.filter((c) => !busy.includes(c))
  if (empty.length) {
    await orderModule.cancelOrderChange(empty.map((c) => c.id))
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .info(`Order ${orderId}: cancelled ${empty.length} empty open order edit(s)`)
  }
  if (busy.length) {
    const kind = busy[0].change_type || "change"
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      kind === "edit"
        ? "This order has an unfinished edit. Open the order in Medusa's order page and confirm or cancel the edit, then try again."
        : `This order has an open ${kind} request. Finish or cancel it in Medusa's order page, then try again.`
    )
  }
}

async function fulfillments(container: MedusaContainer, orderId: string) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "fulfillments.id",
      "fulfillments.canceled_at",
      "fulfillments.shipped_at",
      "fulfillments.delivered_at",
    ],
    filters: { id: orderId },
  })
  const order = data?.[0] as { fulfillments?: (Fulfillment | null)[] | null } | undefined
  return (order?.fulfillments || []).filter(
    (f): f is Fulfillment => Boolean(f && !f.canceled_at)
  )
}

/** Records the status (and when it changed) on the order itself. */
export async function recordOrderStatus(
  container: MedusaContainer,
  orderId: string,
  status: OrderStatus,
  actorId?: string | null
) {
  const orderModule = container.resolve(Modules.ORDER) as {
    retrieveOrder: (
      id: string,
      config?: { select?: string[] }
    ) => Promise<{ metadata?: Record<string, unknown> | null }>
    updateOrders: (id: string, data: { metadata: Record<string, unknown> }) => Promise<unknown>
  }
  const order = await orderModule.retrieveOrder(orderId, { select: ["id", "metadata"] })
  const metadata = order.metadata && typeof order.metadata === "object" ? { ...order.metadata } : {}
  const history = Array.isArray(metadata.store_status_history)
    ? (metadata.store_status_history as unknown[]).slice(-19)
    : []
  const at = new Date().toISOString()
  await orderModule.updateOrders(orderId, {
    metadata: {
      ...metadata,
      store_status: status,
      [`store_${status}_at`]: at,
      store_status_history: [...history, { status, at, by: actorId || null }],
    },
  })
}

/**
 * Ships the order: books the Medusa fulfilment and shipment behind the
 * scenes (with PostEx tracking when there is a booking) and emails the
 * customer, exactly once.
 */
async function ensureShipped(
  container: MedusaContainer,
  orderId: string,
  actorId?: string | null,
  skipEmail = false
) {
  const live = await fulfillments(container, orderId)
  if (live.some((f) => f.shipped_at)) {
    return
  }
  await shipPostexOrderWorkflow(container).run({
    input: { order_id: orderId, created_by: actorId, allow_unassigned: true, skip_email: skipEmail },
  })
}

async function ensureDelivered(
  container: MedusaContainer,
  orderId: string,
  actorId?: string | null
) {
  // Going straight to delivered (for example a shop pickup) sends no
  // "on its way" email.
  await ensureShipped(container, orderId, actorId, true)
  const live = await fulfillments(container, orderId)
  for (const f of live) {
    if (f.shipped_at && !f.delivered_at) {
      await markOrderFulfillmentAsDeliveredWorkflow(container).run({
        input: { orderId, fulfillmentId: f.id, no_notification: true },
      })
    }
  }
}

async function cancelEverything(
  container: MedusaContainer,
  orderId: string,
  warnings: string[]
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const postex: PostexModuleService = container.resolve(POSTEX_MODULE)

  if (await postex.getActiveShipmentForOrder(orderId)) {
    try {
      await cancelPostexShipmentWorkflow(container).run({ input: { order_id: orderId } })
    } catch (error) {
      warnings.push(
        `The PostEx booking could not be cancelled (${message(error)}). Cancel it in the PostEx portal.`
      )
      logger.warn(`Order ${orderId}: PostEx cancel failed: ${message(error)}`)
    }
  }

  const live = await fulfillments(container, orderId)
  for (const f of live) {
    if (!f.shipped_at) {
      await cancelOrderFulfillmentWorkflow(container).run({
        input: { order_id: orderId, fulfillment_id: f.id, no_notification: true },
      })
    }
  }

  // A parcel that already left cannot be "unshipped" in Medusa; the order is
  // then marked cancelled here only, and stock is left as it is.
  const stillShipped = (await fulfillments(container, orderId)).some((f) => f.shipped_at)
  if (stillShipped) {
    warnings.push(
      "This order had already shipped, so stock was not put back and the customer was not emailed. Adjust inventory when the parcel returns."
    )
    return
  }
  try {
    await cancelOrderWorkflow(container).run({ input: { order_id: orderId } })
  } catch (error) {
    // Still record the cancellation (the PostEx booking may already be
    // gone), and tell the admin what was left undone.
    warnings.push(
      `The order is marked cancelled, but Medusa could not fully cancel it (${message(error)}), so stock may not be back and no email was sent.`
    )
    logger.warn(`Order ${orderId}: cancelOrderWorkflow failed: ${message(error)}`)
  }
}

export async function changeOrderStatus(
  container: MedusaContainer,
  orderId: string,
  next: OrderStatus,
  actorId?: string | null
): Promise<StatusChangeResult> {
  // Decide from what the shop has recorded, not the PostEx booking, so an
  // order that PostEx shows as on its way still gets shipped properly.
  const current = await currentOrderStatus(container, orderId, { courier: false })
  if (current === next) {
    return { status: current, warnings: [] }
  }
  if (!NEXT_STATUSES[current].includes(next)) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `A ${current} order cannot be marked ${next}.`
    )
  }

  const warnings: string[] = []
  await clearAbandonedOrderEdits(container, orderId)
  if (next === "shipped") {
    await ensureShipped(container, orderId, actorId)
  } else if (next === "delivered") {
    await ensureDelivered(container, orderId, actorId)
  } else if (next === "cancelled") {
    await cancelEverything(container, orderId, warnings)
  }
  await recordOrderStatus(container, orderId, next, actorId)
  return { status: await currentOrderStatus(container, orderId), warnings }
}

/**
 * PostEx reported the parcel delivered. The booking already reads as
 * delivered, so bring Medusa's records and the stored status in line.
 */
export async function markDeliveredByCourier(container: MedusaContainer, orderId: string) {
  const current = await currentOrderStatus(container, orderId)
  if (current === "cancelled") {
    return
  }
  if ((await currentOrderStatus(container, orderId, { courier: false })) === "delivered") {
    return
  }
  await clearAbandonedOrderEdits(container, orderId)
  await ensureDelivered(container, orderId, null)
  await recordOrderStatus(container, orderId, "delivered", "postex")
}

export type CustomCourier = {
  name: string
  tracking_number: string
  tracking_url?: string | null
}

function cleanCourier(input: Partial<CustomCourier>): CustomCourier {
  const name = String(input.name ?? "").trim()
  const trackingNumber = String(input.tracking_number ?? "").trim()
  const rawUrl = String(input.tracking_url ?? "").trim()
  if (!name || name.length > 60) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Enter the courier's name (up to 60 characters).")
  }
  if (!trackingNumber || trackingNumber.length > 80) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Enter the tracking ID (up to 80 characters).")
  }
  let url: string | null = null
  if (rawUrl) {
    try {
      const parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`)
      if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname.includes(".")) throw new Error()
      url = parsed.toString()
    } catch {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "The tracking link is not a valid web address.")
    }
  }
  return { name, tracking_number: trackingNumber, tracking_url: url }
}

/**
 * The parcel went with a courier other than PostEx. Stores the courier and
 * tracking on the order (shown to the customer), and ships a new order.
 */
export async function setCustomCourier(
  container: MedusaContainer,
  orderId: string,
  input: Partial<CustomCourier>,
  actorId?: string | null
): Promise<StatusChangeResult> {
  const courier = cleanCourier(input)
  const postex: PostexModuleService = container.resolve(POSTEX_MODULE)
  if (await postex.getActiveShipmentForOrder(orderId)) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "This order is booked with PostEx. Cancel the PostEx booking first to use another courier."
    )
  }
  const current = await currentOrderStatus(container, orderId, { courier: false })
  if (current === "cancelled") {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This order is cancelled.")
  }

  const orderModule = container.resolve(Modules.ORDER) as {
    retrieveOrder: (
      id: string,
      config?: { select?: string[] }
    ) => Promise<{ metadata?: Record<string, unknown> | null }>
    updateOrders: (id: string, data: { metadata: Record<string, unknown> }) => Promise<unknown>
  }
  const order = await orderModule.retrieveOrder(orderId, { select: ["id", "metadata"] })
  await orderModule.updateOrders(orderId, {
    metadata: {
      ...(order.metadata || {}),
      store_courier: { ...courier, added_at: new Date().toISOString(), by: actorId || null },
    },
  })

  if (current === "new") {
    await clearAbandonedOrderEdits(container, orderId)
    const live = await fulfillments(container, orderId)
    if (!live.some((f) => f.shipped_at)) {
      await shipPostexOrderWorkflow(container).run({
        input: {
          order_id: orderId,
          created_by: actorId,
          allow_unassigned: true,
          custom_courier: courier,
        },
      })
    }
    await recordOrderStatus(container, orderId, "shipped", actorId)
  }
  return { status: await currentOrderStatus(container, orderId), warnings: [] }
}
