import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendOrderPlacedEmailWorkflow } from "../workflows/smtp/send-order-placed-email"

/**
 * Resend order-placed customer/admin emails for one order.
 *
 *   ORDER_ID=order_... yarn medusa exec ./src/scripts/resend-order-placed-email.ts
 */
export default async function resendOrderPlacedEmail({
  container,
}: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const orderId = process.env.ORDER_ID?.trim()
  if (!orderId) {
    throw new Error("Set ORDER_ID to the Medusa order id to resend")
  }

  logger.info(`Resending order-placed emails for ${orderId}`)
  const { result } = await sendOrderPlacedEmailWorkflow(container).run({
    input: { order_id: orderId },
  })
  logger.info(`Resend result: ${JSON.stringify(result)}`)
}
