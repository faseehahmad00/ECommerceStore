import { storeName } from "../../../lib/store-profile"
import {
  contactLineHtml,
  contactLineText,
  accent,
  buildGuestOrderConfirmUrl,
  buildOrderSummaryHtml,
  buildOrderSummaryText,
  buildTrackingHtml,
  buildTrackingText,
  emailLayout,
  escapeHtml,
  type OrderEmailOrder,
  type TrackingInfo,
} from "./shared"

type OrderShippedEmailInput = {
  order: OrderEmailOrder
  tracking?: TrackingInfo[]
}

export function buildOrderShippedEmail({
  order,
  tracking = [],
}: OrderShippedEmailInput) {
  const orderNumber = order.display_id ?? order.id
  const orderUrl = buildGuestOrderConfirmUrl(order.id)
  const customerName = [
    order.shipping_address?.first_name,
    order.shipping_address?.last_name,
  ]
    .filter(Boolean)
    .join(" ")

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;">Your order has shipped</h1>
    <p style="margin:0 0 16px;line-height:1.5;">
      ${customerName ? `Hi ${escapeHtml(customerName)},` : "Hi,"}
      your order <strong>#${escapeHtml(String(orderNumber))}</strong> has been shipped.
    </p>
    ${buildTrackingHtml(tracking)}
    <p style="margin:16px 0 8px;"><strong>Order summary</strong></p>
    ${buildOrderSummaryHtml(order)}
    <p style="margin:16px 0;">
      <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:${accent()};color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;">View your order</a>
    </p>
    ${contactLineHtml()}
  `

  const subject = `Order #${orderNumber} shipped — ${storeName()}`
  const trackingText = buildTrackingText(tracking)

  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      `Your order #${orderNumber} has been shipped from ${storeName()}.`,
      trackingText,
      "",
      "Order summary:",
      buildOrderSummaryText(order),
      `View your order: ${orderUrl}`,
      contactLineText(),
    ]
      .filter((line) => line !== null)
      .join("\n"),
  }
}
