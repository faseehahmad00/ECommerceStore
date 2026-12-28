import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { isOrderDelivered, type EligibilityOrder } from "../../lib/review-eligibility"
import { SMTP_MODULE } from "../../modules/smtp"
import type SmtpModuleService from "../../modules/smtp/service"
import { recordEmailNotification } from "../smtp/record-email-notification"
import { buildReviewRequestEmail } from "../smtp/templates/review-request"
import { isGuestCheckoutEmail, loadStoreProfile } from "../../lib/store-profile"

const DAY = 24 * 60 * 60 * 1000
/** Ask after the customer has had the product for a few days, and not for old orders. */
export const REVIEW_REQUEST_AFTER_DAYS = 3
export const REVIEW_REQUEST_WINDOW_DAYS = 30

type DeliveredOrder = Omit<EligibilityOrder, "items"> & {
  display_id?: number | null
  email?: string | null
  customer?: { has_account?: boolean | null } | null
  created_at?: string | Date
  shipping_address?: { first_name?: string | null } | null
  items?: ({ product_id?: string | null; product_title?: string | null; product_handle?: string | null } | null)[] | null
}

/** When the order was delivered: PostEx webhook time, else the fulfillment's delivered_at. */
export function deliveredAt(order: DeliveredOrder): Date | null {
  const postex = order.metadata?.postex as { last_webhook_at?: string } | undefined
  const candidates = [
    postex?.last_webhook_at,
    ...(order.fulfillments ?? []).map((f) => f?.delivered_at ?? undefined),
  ]
    .filter(Boolean)
    .map((value) => new Date(value as string))
    .filter((date) => !Number.isNaN(date.getTime()))
  return candidates.length ? new Date(Math.max(...candidates.map((d) => d.getTime()))) : null
}

const sendReviewRequestsStep = createStep(
  "send-review-request-emails",
  async (input: { now?: string }, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    await loadStoreProfile(container)
    if (!(await smtp.getSettings())) {
      return new StepResponse({ sent: 0, skipped: "no_smtp" })
    }

    const now = input.now ? new Date(input.now) : new Date()
    const since = new Date(now.getTime() - (REVIEW_REQUEST_WINDOW_DAYS + 30) * DAY)
    const { data } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "customer.has_account",
        "created_at",
        "canceled_at",
        "metadata",
        "shipping_address.first_name",
        "items.product_id",
        "items.product_title",
        "items.product_handle",
        "fulfillments.delivered_at",
      ],
      filters: { created_at: { $gte: since } },
    })

    let sent = 0
    for (const order of data as DeliveredOrder[]) {
      if (!order.email || isGuestCheckoutEmail(order.email) || !isOrderDelivered(order)) {
        continue
      }
      // Reviews are tied to the account that placed the order, so only ask
      // account holders; a guest could not submit the review we ask for.
      if (!order.customer?.has_account) {
        continue
      }
      const at = deliveredAt(order)
      if (!at) {
        continue
      }
      const age = now.getTime() - at.getTime()
      if (age < REVIEW_REQUEST_AFTER_DAYS * DAY || age > REVIEW_REQUEST_WINDOW_DAYS * DAY) {
        continue
      }
      const sendKey = `review-request:${order.id}`
      if (await smtp.hasBeenSent(sendKey)) {
        continue
      }
      const seen = new Set<string>()
      const items = (order.items ?? [])
        .filter((item): item is NonNullable<typeof item> => Boolean(item?.product_handle && item.product_id))
        .filter((item) => !seen.has(item.product_id!) && seen.add(item.product_id!))
        .map((item) => ({ title: item.product_title || "Your item", handle: item.product_handle! }))
      if (!items.length) {
        continue
      }
      const email = buildReviewRequestEmail({
        first_name: order.shipping_address?.first_name,
        order_number: order.display_id ?? order.id,
        items,
      })
      try {
        await smtp.sendEmail({ to: order.email, subject: email.subject, html: email.html, text: email.text })
        await smtp.markSent(sendKey)
        await recordEmailNotification(container, {
          to: order.email,
          template: "review-request",
          orderId: order.id,
          subject: email.subject,
        })
        sent += 1
      } catch (error) {
        logger.error(
          `Review request email failed for ${order.id}: ${error instanceof Error ? error.message : String(error)}`
        )
      }
    }
    if (sent) {
      logger.info(`Sent ${sent} review request email(s)`)
    }
    return new StepResponse({ sent })
  }
)

export const sendReviewRequestsWorkflow = createWorkflow(
  "send-review-requests",
  (input: { now?: string }) => new WorkflowResponse(sendReviewRequestsStep(input))
)
