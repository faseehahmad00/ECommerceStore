import { storeName, storeCurrency } from "../../../lib/store-profile"
import {
  accent,
  buildGuestOrderConfirmUrl,
  buildOrderSummaryHtml,
  buildOrderSummaryText,
  emailLayout,
  escapeHtml,
  formatMoney,
  type OrderEmailOrder,
} from "./shared"

type OrderCanceledEmailInput = {
  order: OrderEmailOrder
  refunded?: boolean
  refund_amount?: number | null
}

export function buildOrderCanceledEmail({
  order,
  refunded = false,
  refund_amount,
}: OrderCanceledEmailInput) {
  const orderNumber = order.display_id ?? order.id
  const orderUrl = buildGuestOrderConfirmUrl(order.id)
  const customerName = [
    order.shipping_address?.first_name,
    order.shipping_address?.last_name,
  ]
    .filter(Boolean)
    .join(" ")

  const refundLine =
    refunded && refund_amount != null
      ? `<p style="margin:0 0 16px;line-height:1.5;">A refund of <strong>${escapeHtml(
          formatMoney(refund_amount, order.currency_code || storeCurrency())
        )}</strong> has been processed.</p>`
      : refunded
        ? `<p style="margin:0 0 16px;line-height:1.5;">Any captured payment will be refunded.</p>`
        : ""

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;">Order cancelled</h1>
    <p style="margin:0 0 16px;line-height:1.5;">
      Hello${customerName ? ` ${escapeHtml(customerName)}` : ""},
      your order <strong>#${escapeHtml(String(orderNumber))}</strong> has been cancelled
      and will not be shipped.
    </p>
    ${refundLine}
    <p style="margin:0 0 16px;line-height:1.5;color:#64748b;font-size:14px;">
      If you did not request this cancellation or have questions, reply to this email
      or contact us and we will help.
    </p>
    <p style="margin:16px 0 8px;"><strong>Order summary</strong></p>
    ${buildOrderSummaryHtml(order)}
    <p style="margin:16px 0;">
      <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:${accent()};color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;">View your order</a>
    </p>
  `

  const text = [
    `Order #${orderNumber} has been cancelled and will not be shipped.`,
    refunded
      ? refund_amount != null
        ? `Refund: ${formatMoney(refund_amount, order.currency_code || storeCurrency())}`
        : "A refund will be processed."
      : null,
    buildOrderSummaryText(order),
    `View your order: ${orderUrl}`,
    "",
    "If you have questions, reply to this email or contact us.",
  ]
    .filter(Boolean)
    .join("\n\n")

  const subject = `Order #${orderNumber} cancelled — ${storeName()}`
  return {
    subject,
    html: emailLayout(subject, body),
    text,
  }
}
