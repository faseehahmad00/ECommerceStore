import { storeName } from "../../../lib/store-profile"
import {
  contactLineHtml,
  contactLineText,
  accent,
  buildGuestOrderConfirmUrl,
  buildOrderSummaryHtml,
  buildOrderSummaryText,
  emailLayout,
  escapeHtml,
  type OrderEmailOrder,
} from "./shared"

export function buildOrderFulfilledEmail(order: OrderEmailOrder) {
  const orderNumber = order.display_id ?? order.id
  const orderUrl = buildGuestOrderConfirmUrl(order.id)
  const customerName = [
    order.shipping_address?.first_name,
    order.shipping_address?.last_name,
  ]
    .filter(Boolean)
    .join(" ")
  const greeting = customerName
    ? `Hello ${escapeHtml(customerName)},`
    : "Hello,"

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;">Your order is being prepared</h1>
    <p style="margin:0 0 16px;line-height:1.5;">
      ${greeting}
      your items for order <strong>#${escapeHtml(String(orderNumber))}</strong>
      have been packed. The order will be shipped shortly — we will email you
      again once it is on its way.
    </p>
    ${buildOrderSummaryHtml(order)}
    <p style="margin:16px 0;">
      <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:${accent()};color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;">View your order</a>
    </p>
    ${contactLineHtml()}
  `

  const subject = `Order #${orderNumber} is being prepared — ${storeName()}`
  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      `Hello${customerName ? ` ${customerName}` : ""},`,
      `Your items for order #${orderNumber} have been packed. The order will be shipped shortly.`,
      "We will email you again once it is on its way.",
      buildOrderSummaryText(order),
      `View your order: ${orderUrl}`,
      contactLineText(),
    ].join("\n"),
  }
}
