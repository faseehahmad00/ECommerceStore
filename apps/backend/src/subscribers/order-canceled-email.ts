import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendOrderCanceledEmailWorkflow } from "../workflows/smtp/send-order-canceled-email"

/**
 * Medusa order cancel only (admin / API cancel order).
 * PostEx "Cancel for PostEx" does not emit order.canceled and must not email.
 */
export default async function orderCanceledEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    // Brief delay so canceled_at / totals settle before we load the order.
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await sendOrderCanceledEmailWorkflow(container).run({
      input: {
        order_id: data.id,
        refunded: false,
      },
    })
  } catch (error) {
    logger.error(
      `order.canceled email subscriber failed for ${data.id}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    throw error
  }
}

export const config: SubscriberConfig = {
  event: "order.canceled",
}
