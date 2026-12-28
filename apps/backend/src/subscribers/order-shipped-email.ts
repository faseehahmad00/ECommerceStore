import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendOrderShippedEmailWorkflow } from "../workflows/smtp/send-order-shipped-email"

type ShipmentEvent = {
  id?: string
  fulfillment_id?: string
  order_id?: string
  no_notification?: boolean
}

/**
 * Admin "Fulfill items" + notify emits `order.fulfillment_created`.
 * Admin "Mark as shipped" + notify emits `shipment.created`.
 * Separate templates so packing is not described as already shipped.
 */
export default async function orderShippedEmailHandler({
  event: { data, name },
  container,
}: SubscriberArgs<ShipmentEvent>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const fulfillmentId = data.fulfillment_id || data.id
  if (!fulfillmentId) {
    logger.warn(
      `order-shipped email skipped; no fulfillment id on ${name || "event"}`
    )
    return
  }

  const kind = name === "order.fulfillment_created" ? "fulfilled" : "shipped"

  try {
    await sendOrderShippedEmailWorkflow(container).run({
      input: {
        fulfillment_id: fulfillmentId,
        no_notification: Boolean(data.no_notification),
        kind,
      },
    })
  } catch (error) {
    logger.error(
      `${kind} email subscriber failed for ${fulfillmentId}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    throw error
  }
}

export const config: SubscriberConfig = {
  event: ["shipment.created", "order.fulfillment_created"],
}
