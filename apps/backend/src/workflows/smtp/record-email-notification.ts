import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

type RecordEmailNotificationInput = {
  to: string
  template: string
  orderId?: string | null
  subject?: string
}

/**
 * N-47: after a successful SMTP send, record an Admin notification on the
 * email channel. Local notification provider logs it; SMTP already delivered.
 */
export async function recordEmailNotification(
  container: MedusaContainer,
  input: RecordEmailNotificationInput
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    const notification = container.resolve(Modules.NOTIFICATION)
    await notification.createNotifications({
      to: input.to,
      channel: "email",
      template: input.template,
      resource_type: input.orderId ? "order" : undefined,
      resource_id: input.orderId || undefined,
      data: {
        order_id: input.orderId || null,
        recipient: input.to,
        template: input.template,
        subject: input.subject || null,
      },
    })
  } catch (error) {
    logger.warn(
      `Could not record Admin email notification for ${input.template}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }
}
