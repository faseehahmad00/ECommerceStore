import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SMTP_MODULE } from "../modules/smtp"
import type SmtpModuleService from "../modules/smtp/service"
import { recordEmailNotification } from "../workflows/smtp/record-email-notification"
import { buildOrderTransferEmail } from "../workflows/smtp/templates/order-transfer"
import { isGuestCheckoutEmail, loadStoreProfile, storefrontPage } from "../lib/store-profile"

/**
 * Medusa creates the transfer token but sends nothing. Email the link to the
 * address on the order, so only the person who placed it can accept.
 */
export default async function orderTransferEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string; order_change_id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
  await loadStoreProfile(container)

  if (!(await smtp.getSettings())) {
    logger.warn(`Skipping order-transfer email for ${data.id}; SMTP not configured`)
    return
  }

  const { data: changes } = await query.graph({
    entity: "order_change",
    fields: ["id", "actions.action", "actions.details", "order.id", "order.display_id", "order.email"],
    filters: { id: data.order_change_id },
  })
  const change = changes[0] as unknown as
    | {
        actions?: { action?: string; details?: { token?: string; original_email?: string } }[]
        order?: { id: string; display_id?: number; email?: string | null }
      }
    | undefined
  const action = change?.actions?.find((a) => a?.action === "TRANSFER_CUSTOMER")
  const token = action?.details?.token
  const to = action?.details?.original_email || change?.order?.email
  if (!token || !to || isGuestCheckoutEmail(to)) {
    logger.warn(`Order-transfer email for ${data.id} not sent: no token or no real email on the order`)
    return
  }

  const transferUrl = storefrontPage(
    `/order/${encodeURIComponent(data.id)}/transfer/${encodeURIComponent(token)}`
  )
  const message = buildOrderTransferEmail({
    order_number: change?.order?.display_id ?? data.id,
    transfer_url: transferUrl,
  })

  await smtp.sendEmail({ to, subject: message.subject, html: message.html, text: message.text })
  await recordEmailNotification(container, {
    to,
    template: "order-transfer",
    orderId: data.id,
    subject: message.subject,
  })
  logger.info(`Sent order-transfer email for ${data.id}`)
}

export const config: SubscriberConfig = {
  event: "order.transfer_requested",
}
