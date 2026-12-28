import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { SMTP_MODULE } from "../../modules/smtp"
import type SmtpModuleService from "../../modules/smtp/service"
import { canonicalizePostexTrackingUrl } from "../../modules/postex/utils/tracking-url"

/** PostEx links are rebuilt from the number; another courier's link is kept as given. */
function trackingUrlFor(
  courier: string | null | undefined,
  trackingNumber?: string | null,
  storedUrl?: string | null
): string | null {
  if (courier && /postex/i.test(courier)) {
    return canonicalizePostexTrackingUrl(trackingNumber, storedUrl)
  }
  return storedUrl?.trim() || null
}
import type { OrderEmailOrder, TrackingInfo } from "./templates/shared"
import { recordEmailNotification } from "./record-email-notification"
import { buildOrderFulfilledEmail } from "./templates/order-fulfilled"
import { buildOrderShippedEmail } from "./templates/order-shipped"
import { isGuestCheckoutEmail, loadStoreProfile } from "../../lib/store-profile"

export type FulfillmentEmailKind = "fulfilled" | "shipped"

type SendOrderShippedEmailInput = {
  fulfillment_id: string
  no_notification?: boolean
  kind?: FulfillmentEmailKind
  /**
   * When set (e.g. "postex"), uses a distinct send key so PostEx ship emails
   * are not skipped by a prior stock-admin attempt for the same fulfillment.
   */
  send_key_prefix?: string
  /** Optional courier label on tracking rows. */
  courier?: string | null
  /** Explicit PostEx tracking so the email is not empty if labels lag. */
  tracking_number?: string | null
  tracking_url?: string | null
}

type EmailStepResult = {
  skipped: boolean
  reason?: string
  to?: string
}

const ORDER_SUMMARY_FIELDS = [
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
] as const

const sendOrderShippedEmailStep = createStep(
  "send-order-shipped-email",
  async (
    input: SendOrderShippedEmailInput,
    { container }
  ): Promise<StepResponse<EmailStepResult>> => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    await loadStoreProfile(container)
    const kind: FulfillmentEmailKind = input.kind === "fulfilled" ? "fulfilled" : "shipped"
    const template = kind === "fulfilled" ? "order-fulfilled" : "order-shipped"
    const sendKey = input.send_key_prefix
      ? `${template}:${input.send_key_prefix}:${input.fulfillment_id}`
      : `${template}:${input.fulfillment_id}`

    logger.info(
      `Preparing ${template} email for fulfillment ${input.fulfillment_id} (no_notification=${String(input.no_notification)})`
    )

    try {
      if (input.no_notification) {
        logger.info(
          `Skipping ${template} email; notify customer was not selected for fulfillment ${input.fulfillment_id}`
        )
        return new StepResponse({ skipped: true, reason: "no_notification" })
      }

      if (await smtp.hasBeenSent(sendKey)) {
        logger.info(
          `Skipping ${template} email; already sent for ${input.fulfillment_id}`
        )
        return new StepResponse({ skipped: true, reason: "already_sent" })
      }

      const settings = await smtp.getSettings()
      if (!settings) {
        logger.warn(
          `Skipping ${template} email; SMTP settings are not configured`
        )
        return new StepResponse({ skipped: true, reason: "no_smtp" })
      }

      const { data: fulfillments } = await query.graph({
        entity: "fulfillment",
        fields: [
          "id",
          "labels.tracking_number",
          "labels.tracking_url",
          "labels.label_url",
          "order.id",
        ],
        filters: { id: input.fulfillment_id },
      })

      const fulfillment = fulfillments?.[0] as
        | {
            id: string
            labels?: Array<{
              tracking_number?: string | null
              tracking_url?: string | null
              label_url?: string | null
            }> | null
            order?: { id?: string } | null
          }
        | undefined

      let orderId = fulfillment?.order?.id
      let tracking: TrackingInfo[] = (fulfillment?.labels || []).map((label) => ({
        tracking_number: label?.tracking_number,
        tracking_url: trackingUrlFor(
          input.courier,
          label?.tracking_number,
          label?.tracking_url
        ),
        label_url: null,
        courier: input.courier || null,
      }))

      if (!orderId) {
        const { data: links } = await query.graph({
          entity: "order_fulfillment",
          fields: ["order_id", "fulfillment_id"],
          filters: { fulfillment_id: input.fulfillment_id },
        })
        const link = links?.[0] as { order_id?: string } | undefined
        orderId = link?.order_id
      }

      if (!orderId) {
        logger.warn(
          `Skipping ${template} email; order for fulfillment ${input.fulfillment_id} not found`
        )
        return new StepResponse({ skipped: true, reason: "order_not_found" })
      }

      const { data: orders } = await query.graph({
        entity: "order",
        fields: [
          ...ORDER_SUMMARY_FIELDS,
          "fulfillments.id",
          "fulfillments.labels.tracking_number",
          "fulfillments.labels.tracking_url",
          "fulfillments.labels.label_url",
        ],
        filters: { id: orderId },
      })

      const order = orders?.[0] as
        | (OrderEmailOrder & {
            fulfillments?: Array<{
              id: string
              labels?: Array<{
                tracking_number?: string | null
                tracking_url?: string | null
                label_url?: string | null
              }> | null
            }> | null
          })
        | undefined

      if (!order) {
        logger.warn(`Skipping ${template} email; order ${orderId} not found`)
        return new StepResponse({ skipped: true, reason: "order_not_found" })
      }

      if (!tracking.length) {
        const matchedFulfillment = order.fulfillments?.find(
          (item) => item.id === input.fulfillment_id
        )
        tracking = (matchedFulfillment?.labels || []).map((label) => ({
          tracking_number: label?.tracking_number,
          tracking_url: trackingUrlFor(
          input.courier,
            label?.tracking_number,
            label?.tracking_url
          ),
          label_url: null,
          courier: input.courier || null,
        }))
      }

      if (input.tracking_number) {
        const explicitUrl = trackingUrlFor(
          input.courier,
          input.tracking_number,
          input.tracking_url
        )
        const already = tracking.some(
          (item) => item.tracking_number === input.tracking_number
        )
        if (!already) {
          tracking = [
            {
              tracking_number: input.tracking_number,
              tracking_url: explicitUrl,
              label_url: null,
              courier: input.courier || null,
            },
            ...tracking,
          ]
        } else {
          tracking = tracking.map((item) =>
            item.tracking_number === input.tracking_number
              ? {
                  ...item,
                  tracking_url: explicitUrl || item.tracking_url,
                  courier: item.courier || input.courier || null,
                }
              : item
          )
        }
      }

      if (input.courier && tracking.length) {
        tracking = tracking.map((item) => ({
          ...item,
          courier: item.courier || input.courier,
        }))
      }

      if (!order.email || isGuestCheckoutEmail(order.email)) {
        logger.warn(
          `Skipping ${template} email; order ${order.id} has no customer email`
        )
        return new StepResponse({ skipped: true, reason: "no_email" })
      }

      const email =
        kind === "fulfilled"
          ? buildOrderFulfilledEmail(order)
          : buildOrderShippedEmail({
              order,
              tracking,
            })
      const delivery = await smtp.sendEmail({
        to: order.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
      })
      await smtp.markSent(sendKey)
      await recordEmailNotification(container, {
        to: order.email,
        template,
        orderId: order.id,
        subject: email.subject,
      })
      logger.info(
        `${delivery.queued ? "Queued" : "Sent"} ${template} email for fulfillment ${input.fulfillment_id} to ${order.email}`
      )
      return new StepResponse({ skipped: false, to: order.email })
    } catch (error) {
      logger.error(
        `Failed to send ${template} email for ${input.fulfillment_id}: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
      throw error
    }
  }
)

export const sendOrderShippedEmailWorkflow = createWorkflow(
  "send-order-shipped-email",
  (input: SendOrderShippedEmailInput) => {
    const result = sendOrderShippedEmailStep(input)
    return new WorkflowResponse(result)
  }
)
