import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendOrderPlacedEmailWorkflow } from "../workflows/smtp/send-order-placed-email"

export default async function orderPlacedEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    // Let checkout finish and free the event loop before opening SMTP.
    await new Promise((resolve) => setTimeout(resolve, 3000))
    await sendOrderPlacedEmailWorkflow(container).run({
      input: {
        order_id: data.id,
      },
    })
  } catch (error) {
    logger.error(
      `order.placed email subscriber failed for ${data.id}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    throw error
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
