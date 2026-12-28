import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import {
  createOrderFulfillmentWorkflow,
  createOrderShipmentWorkflow,
} from "@medusajs/medusa/core-flows"
import { POSTEX_MODULE } from "../../modules/postex"
import type PostexModuleService from "../../modules/postex/service"
import { postexTrackingUrl } from "../../modules/postex/utils/tracking-url"
import { sendOrderShippedEmailWorkflow } from "../smtp/send-order-shipped-email"

export type ShipPostexOrderInput = {
  order_id: string
  created_by?: string | null
  /** When true, allow shipping without an active PostEx booking. */
  allow_unassigned?: boolean
  /** Skip the customer's shipped email (e.g. the order is being marked delivered directly). */
  skip_email?: boolean
  /** Shipped with another courier: use its name and tracking instead of PostEx. */
  custom_courier?: {
    name: string
    tracking_number: string
    tracking_url?: string | null
  } | null
}

const shipPostexOrderStep = createStep(
  "ship-postex-order",
  async (input: ShipPostexOrderInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const postex: PostexModuleService = container.resolve(POSTEX_MODULE)

    const { data: orders } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "items.id",
        "items.quantity",
        "items.detail.fulfilled_quantity",
        "fulfillments.id",
        "fulfillments.canceled_at",
        "fulfillments.shipped_at",
        "fulfillments.items.line_item_id",
        "fulfillments.items.quantity",
      ],
      filters: { id: input.order_id },
    })

    const order = orders?.[0] as
      | {
          id: string
          items?: Array<{
            id: string
            quantity?: number
            detail?: { fulfilled_quantity?: number | string | null }
          }> | null
          fulfillments?: Array<{
            id: string
            canceled_at?: string | Date | null
            shipped_at?: string | Date | null
            items?: Array<{
              line_item_id?: string
              quantity?: number
            }> | null
          }> | null
        }
      | undefined

    if (!order) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Order not found")
    }

    const custom = input.custom_courier || null
    const shipment = custom ? null : await postex.getActiveShipmentForOrder(input.order_id)
    if (!custom && !shipment && !input.allow_unassigned) {
      const latest = await postex.getLatestShipmentForOrder(input.order_id)
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        latest
          ? "PostEx shipment is cancelled. Re-assign before marking as shipped, or confirm shipping without tracking."
          : "Order is not assigned to PostEx. Assign first, or confirm shipping without tracking."
      )
    }

    const trackingNumber = custom ? custom.tracking_number : shipment?.tracking_number
    const trackingUrl = custom
      ? custom.tracking_url || undefined
      : trackingNumber
        ? postexTrackingUrl(trackingNumber)
        : undefined
    const courierName = custom ? custom.name : trackingNumber ? "PostEx" : null

    const itemsToFulfill = (order.items || [])
      .map((item) => {
        const qty = Number(item.quantity) || 0
        const fulfilled = Number(item.detail?.fulfilled_quantity) || 0
        const remaining = Math.max(0, qty - fulfilled)
        return { id: item.id, quantity: remaining }
      })
      .filter((item) => item.quantity > 0)

    let fulfillmentId: string | undefined

    const openFulfillment = (order.fulfillments || []).find(
      (f) => !f.canceled_at && !f.shipped_at
    )

    if (openFulfillment) {
      fulfillmentId = openFulfillment.id
    } else if (itemsToFulfill.length) {
      const { result: fulfillment } = await createOrderFulfillmentWorkflow(
        container
      ).run({
        input: {
          order_id: input.order_id,
          items: itemsToFulfill,
          no_notification: true,
          created_by: input.created_by || undefined,
        },
      })
      fulfillmentId = fulfillment.id
    } else {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Nothing left to fulfill or ship on this order"
      )
    }

    const { data: refreshed } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "fulfillments.id",
        "fulfillments.canceled_at",
        "fulfillments.shipped_at",
        "fulfillments.items.line_item_id",
        "fulfillments.items.quantity",
      ],
      filters: { id: input.order_id },
    })

    const latest = refreshed?.[0] as typeof order | undefined
    const target =
      (latest?.fulfillments || []).find((f) => f.id === fulfillmentId) ||
      (latest?.fulfillments || []).find((f) => !f.canceled_at && !f.shipped_at)

    if (!target || target.shipped_at) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "No unshipped fulfillment available"
      )
    }

    const shipItems = (target.items || [])
      .map((item) => ({
        id: String(item.line_item_id),
        quantity: Number(item.quantity) || 0,
      }))
      .filter((item) => item.id && item.quantity > 0)

    // Suppress the stock shipment.created email subscriber; we send explicitly
    // below so PostEx tracking is included and a prior send-key cannot block it.
    await createOrderShipmentWorkflow(container).run({
      input: {
        order_id: input.order_id,
        fulfillment_id: target.id,
        items: shipItems,
        labels: trackingNumber
          ? [
              {
                tracking_number: trackingNumber,
                tracking_url: trackingUrl || "",
                label_url: "",
              },
            ]
          : [],
        no_notification: true,
        created_by: input.created_by || undefined,
      },
    })

    if (!input.skip_email) await sendOrderShippedEmailWorkflow(container).run({
      input: {
        fulfillment_id: target.id,
        no_notification: false,
        kind: "shipped",
        send_key_prefix: custom ? "courier" : "postex",
        courier: courierName,
        tracking_number: trackingNumber || null,
        tracking_url: trackingUrl || null,
      },
    })

    return new StepResponse({
      fulfillment_id: target.id,
      tracking_number: trackingNumber || null,
      tracking_url: trackingUrl || null,
      assigned: Boolean(shipment || custom),
    })
  }
)

export const shipPostexOrderWorkflow = createWorkflow(
  "ship-postex-order",
  (input: ShipPostexOrderInput) => {
    const result = shipPostexOrderStep(input)
    return new WorkflowResponse(result)
  }
)
