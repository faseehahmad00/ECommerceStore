import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { SMTP_MODULE } from "../../modules/smtp"
import type SmtpModuleService from "../../modules/smtp/service"
import { recordEmailNotification } from "./record-email-notification"
import {
  buildAdminOrderPlacedEmail,
  buildOrderPlacedEmail,
} from "./templates/order-placed"
import type { OrderEmailOrder } from "./templates/shared"
import { isGuestCheckoutEmail, loadStoreProfile, orderNotificationEmail } from "../../lib/store-profile"

type SendOrderPlacedEmailInput = {
  order_id: string
}

type EmailStepResult = {
  skipped: boolean
  reason?: string
  to?: string
  admin_to?: string
}

const sendOrderPlacedEmailStep = createStep(
  "send-order-placed-email",
  async (
    input: SendOrderPlacedEmailInput,
    { container }
  ): Promise<StepResponse<EmailStepResult>> => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    await loadStoreProfile(container)

    logger.info(`Preparing order-placed email for ${input.order_id}`)

    try {
      const settings = await smtp.getSettings()
      if (!settings) {
        logger.warn(
          "Skipping order-placed email; SMTP settings are not configured"
        )
        return new StepResponse({ skipped: true, reason: "no_smtp" })
      }

      const { data: orders } = await query.graph({
        entity: "order",
        fields: [
          "id",
          "display_id",
          "email",
          "currency_code",
          "created_at",
          "item_subtotal",
          "item_total",
          "shipping_subtotal",
          "shipping_total",
          "discount_total",
          "discount_subtotal",
          "tax_total",
          "total",
          "summary.*",
          "shipping_address.*",
          "items.id",
          "items.title",
          "items.product_title",
          "items.variant_title",
          "items.quantity",
          "items.unit_price",
          "items.subtotal",
          "items.total",
          "items.raw_total",
          "items.raw_unit_price",
          "items.tax_lines.rate",
          "items.tax_lines.code",
          "items.tax_lines.description",
          "shipping_methods.tax_lines.rate",
          "shipping_methods.tax_lines.code",
          "shipping_methods.tax_lines.description",
          "payment_collections.payment_sessions.provider_id",
          "promotions.code",
          "metadata",
        ],
        filters: { id: input.order_id },
      })

      const order = orders?.[0] as OrderEmailOrder | undefined
      if (!order) {
        logger.warn(
          `Skipping order-placed email; order ${input.order_id} not found`
        )
        return new StepResponse({ skipped: true, reason: "order_not_found" })
      }

      let customerTo: string | undefined
      const sendKey = `order-placed:${input.order_id}`
      const isGuestEmail = isGuestCheckoutEmail(order.email)

      if (order.email && !isGuestEmail) {
        if (!(await smtp.hasBeenSent(sendKey))) {
          const email = buildOrderPlacedEmail(order)
          const delivery = await smtp.sendEmail({
            to: order.email,
            subject: email.subject,
            html: email.html,
            text: email.text,
            initialDelayMs: 5000,
          })
          await smtp.markSent(sendKey)
          await recordEmailNotification(container, {
            to: order.email,
            template: "order-placed",
            orderId: order.id,
            subject: email.subject,
          })
          customerTo = order.email
          logger.info(
            `${delivery.queued ? "Queued" : "Sent"} order-placed email for ${input.order_id} to ${order.email}`
          )
        }
      } else {
        logger.info(
          `Skipping customer order-placed email for ${input.order_id}; guest or missing email`
        )
      }

      const adminTo =
        settings.order_notification_email?.trim() ||
        orderNotificationEmail()
      const adminKey = `order-placed-admin:${input.order_id}`
      if (!(await smtp.hasBeenSent(adminKey))) {
        const adminEmail = buildAdminOrderPlacedEmail(order)
        const adminDelivery = await smtp.sendEmail({
          to: adminTo,
          subject: adminEmail.subject,
          html: adminEmail.html,
          text: adminEmail.text,
          initialDelayMs: customerTo ? 1000 : 5000,
        })
        await smtp.markSent(adminKey)
        await recordEmailNotification(container, {
          to: adminTo,
          template: "order-placed-admin",
          orderId: order.id,
          subject: adminEmail.subject,
        })
        logger.info(
          `${adminDelivery.queued ? "Queued" : "Sent"} order-placed admin email for ${input.order_id} to ${adminTo}`
        )
      }

      return new StepResponse({
        skipped: false,
        to: customerTo,
        admin_to: adminTo,
      })
    } catch (error) {
      logger.error(
        `Failed to send order-placed email for ${input.order_id}: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
      return new StepResponse({ skipped: true, reason: "send_failed" })
    }
  }
)

export const sendOrderPlacedEmailWorkflow = createWorkflow(
  "send-order-placed-email",
  (input: SendOrderPlacedEmailInput) => {
    const result = sendOrderPlacedEmailStep(input)
    return new WorkflowResponse(result)
  }
)
