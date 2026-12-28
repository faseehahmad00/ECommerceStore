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
import { buildOrderCanceledEmail } from "./templates/order-canceled"
import type { OrderEmailOrder } from "./templates/shared"
import { isGuestCheckoutEmail, loadStoreProfile } from "../../lib/store-profile"

type SendOrderCanceledEmailInput = {
  order_id: string
  refunded?: boolean
  refund_amount?: number | null
}

type EmailStepResult = {
  skipped: boolean
  reason?: string
  to?: string
}

const sendOrderCanceledEmailStep = createStep(
  "send-order-canceled-email",
  async (
    input: SendOrderCanceledEmailInput,
    { container }
  ): Promise<StepResponse<EmailStepResult>> => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    await loadStoreProfile(container)

    const template = input.refunded ? "order-refunded" : "order-canceled"
    const sendKey = `${template}:${input.order_id}`

    try {
      logger.info(
        `Preparing ${template} email for ${input.order_id}`
      )

      const settings = await smtp.getSettings()
      if (!settings) {
        logger.warn(
          `Skipping ${template} email; SMTP not configured`
        )
        return new StepResponse({ skipped: true, reason: "no_smtp" })
      }

      if (await smtp.hasBeenSent(sendKey)) {
        logger.info(
          `Skipping ${template} email for ${input.order_id}; already sent`
        )
        return new StepResponse({ skipped: true, reason: "already_sent" })
      }

      const { data: orders } = await query.graph({
        entity: "order",
        fields: [
          "id",
          "display_id",
          "email",
          "currency_code",
          "created_at",
          "canceled_at",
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
          "items.tax_lines.rate",
          "items.tax_lines.code",
          "items.tax_lines.description",
          "shipping_methods.tax_lines.rate",
          "shipping_methods.tax_lines.code",
          "shipping_methods.tax_lines.description",
          "payment_collections.payment_sessions.provider_id",
        ],
        filters: { id: input.order_id },
      })

      const order = orders?.[0] as OrderEmailOrder | undefined
      if (!order?.email) {
        logger.info(
          `Skipping ${template} email for ${input.order_id}; no customer email`
        )
        return new StepResponse({ skipped: true, reason: "no_email" })
      }

      if (isGuestCheckoutEmail(order.email)) {
        logger.info(
          `Skipping ${template} email for ${input.order_id}; synthetic guest email`
        )
        return new StepResponse({ skipped: true, reason: "guest_email" })
      }

      const message = buildOrderCanceledEmail({
        order,
        refunded: input.refunded,
        refund_amount: input.refund_amount,
      })

      const delivery = await smtp.sendEmail({
        to: order.email,
        subject: message.subject,
        html: message.html,
        text: message.text,
      })
      await smtp.markSent(sendKey)
      await recordEmailNotification(container, {
        to: order.email,
        template,
        orderId: order.id,
        subject: message.subject,
      })

      logger.info(
        `${delivery.queued ? "Queued" : "Sent"} ${template} email for ${input.order_id} to ${order.email}`
      )
      return new StepResponse({ skipped: false, to: order.email })
    } catch (error) {
      logger.error(
        `${template} email failed for ${input.order_id}: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
      throw error
    }
  }
)

export const sendOrderCanceledEmailWorkflow = createWorkflow(
  "send-order-canceled-email",
  (input: SendOrderCanceledEmailInput) => {
    const result = sendOrderCanceledEmailStep(input)
    return new WorkflowResponse(result)
  }
)
