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
import { buildAdminOrderDeliveredEmail } from "./templates/order-delivered-admin"
import type { OrderEmailOrder, TrackingInfo } from "./templates/shared"
import { loadStoreProfile, orderNotificationEmail } from "../../lib/store-profile"

type SendOrderDeliveredAdminEmailInput = {
  order_id: string
  tracking_number?: string | null
  tracking_url?: string | null
  postex_status?: string | null
}

type EmailStepResult = {
  skipped: boolean
  reason?: string
  admin_to?: string
}

const ORDER_FIELDS = [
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
]

const sendOrderDeliveredAdminEmailStep = createStep(
  "send-order-delivered-admin-email",
  async (
    input: SendOrderDeliveredAdminEmailInput,
    { container }
  ): Promise<StepResponse<EmailStepResult>> => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    await loadStoreProfile(container)

    logger.info(
      `Preparing order-delivered admin email for ${input.order_id}`
    )

    try {
      const settings = await smtp.getSettings()
      if (!settings) {
        logger.warn(
          "Skipping order-delivered admin email; SMTP settings are not configured"
        )
        return new StepResponse({ skipped: true, reason: "no_smtp" })
      }

      const sendKey = `order-delivered-admin:${input.order_id}`
      if (await smtp.hasBeenSent(sendKey)) {
        return new StepResponse({ skipped: true, reason: "already_sent" })
      }

      const { data: orders } = await query.graph({
        entity: "order",
        fields: ORDER_FIELDS,
        filters: { id: input.order_id },
      })

      const order = orders?.[0] as OrderEmailOrder | undefined
      if (!order) {
        logger.warn(
          `Skipping order-delivered admin email; order ${input.order_id} not found`
        )
        return new StepResponse({ skipped: true, reason: "order_not_found" })
      }

      const tracking: TrackingInfo[] = input.tracking_number
        ? [
            {
              tracking_number: input.tracking_number,
              tracking_url: input.tracking_url,
              courier: "PostEx",
            },
          ]
        : []

      const adminTo =
        settings.order_notification_email?.trim() ||
        orderNotificationEmail()
      const email = buildAdminOrderDeliveredEmail({
        order,
        tracking,
        postex_status: input.postex_status,
      })

      const delivery = await smtp.sendEmail({
        to: adminTo,
        subject: email.subject,
        html: email.html,
        text: email.text,
      })
      await smtp.markSent(sendKey)
      await recordEmailNotification(container, {
        to: adminTo,
        template: "order-delivered-admin",
        orderId: order.id,
        subject: email.subject,
      })

      logger.info(
        `${delivery.queued ? "Queued" : "Sent"} order-delivered admin email for ${input.order_id} to ${adminTo}`
      )

      return new StepResponse({
        skipped: false,
        admin_to: adminTo,
      })
    } catch (error) {
      logger.error(
        `Failed to send order-delivered admin email for ${input.order_id}: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
      return new StepResponse({ skipped: true, reason: "send_failed" })
    }
  }
)

export const sendOrderDeliveredAdminEmailWorkflow = createWorkflow(
  "send-order-delivered-admin-email",
  (input: SendOrderDeliveredAdminEmailInput) => {
    const result = sendOrderDeliveredAdminEmailStep(input)
    return new WorkflowResponse(result)
  }
)
