import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendOrderCanceledEmailWorkflow } from "../workflows/smtp/send-order-canceled-email"

/**
 * N-19: refund confirmation. Uses payment capture refunded / order.refund_created
 * style events when available.
 */
export default async function orderRefundedEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id?: string; order_id?: string; amount?: number }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const orderId = data.order_id || data.id
  if (!orderId) {
    return
  }
  try {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await sendOrderCanceledEmailWorkflow(container).run({
      input: {
        order_id: orderId,
        refunded: true,
        refund_amount: data.amount ?? null,
      },
    })
  } catch (error) {
    logger.error(
      `refund email subscriber failed for ${orderId}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    throw error
  }
}

export const config: SubscriberConfig = {
  event: ["order.refund_created", "payment.refunded"],
}
