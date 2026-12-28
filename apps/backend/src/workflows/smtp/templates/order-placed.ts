import { adminUrl, storeName, storeCurrency } from "../../../lib/store-profile"
import {
  bankTransferLines,
  contactLineHtml,
  contactLineText,
  accent,
  buildGuestOrderConfirmUrl,
  buildOrderSummaryHtml,
  buildOrderSummaryText,
  emailLayout,
  escapeHtml,
  formatMoney,
  paymentMethodLabel,
  toAmount,
  type OrderEmailOrder,
} from "./shared"

function firstName(order: OrderEmailOrder) {
  return order.shipping_address?.first_name?.trim() || ""
}

function orderTotal(order: OrderEmailOrder) {
  return (
    toAmount(order.total) ||
    toAmount(order.summary?.total) ||
    0
  )
}

export function buildOrderPlacedEmail(order: OrderEmailOrder) {
  const orderNumber = order.display_id ?? order.id
  const name = firstName(order)
  const currency = order.currency_code || storeCurrency()
  const total = orderTotal(order)
  const paymentLabel = paymentMethodLabel(order)
  const isCod = paymentLabel === "Cash on Delivery"
  const isBank = paymentLabel === "Bank transfer"
  // Single guest-safe CTA (tokenized confirmation). Avoids login-gated
  // /account/orders/details and duplicate links in the summary block.
  const orderUrl = buildGuestOrderConfirmUrl(order.id)
  const bank = isBank ? bankTransferLines() : []

  const bankBlock = isBank
    ? `<p style="margin:0 0 16px;line-height:1.5;">
        Please pay <strong>${escapeHtml(formatMoney(total, currency))}</strong> by bank transfer
        and use your order number as the reference. We send your order once the payment arrives.
      </p>
      <p style="margin:0 0 16px;line-height:1.5;padding:12px;background:#f8fafc;border-radius:8px;">
        ${bank.map((line) => escapeHtml(line)).join("<br/>")}
      </p>`
    : ""

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;">Order confirmed</h1>
    <p style="margin:0 0 16px;line-height:1.5;">
      Hello${name ? ` ${escapeHtml(name)}` : ""},
      thank you for ordering from ${escapeHtml(storeName())}.
      Your order <strong>#${escapeHtml(String(orderNumber))}</strong> is placed.
    </p>
    ${
      isCod
        ? `<p style="margin:0 0 16px;line-height:1.5;">Pay <strong>${escapeHtml(
            formatMoney(total, currency)
          )}</strong> in cash when your order arrives.</p>`
        : ""
    }
    ${bankBlock}
    ${buildOrderSummaryHtml(order)}
    <p style="margin:16px 0;">
      <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:${accent()};color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;">View your order</a>
    </p>
    ${contactLineHtml()}
  `

  const subject = `Order #${orderNumber} placed — ${storeName()}`
  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      `Hello${name ? ` ${name}` : ""},`,
      `Your order #${orderNumber} is placed at ${storeName()}.`,
      isCod
        ? `Pay ${formatMoney(total, currency)} in cash when your order arrives.`
        : null,
      isBank
        ? `Please pay ${formatMoney(total, currency)} by bank transfer and use your order number as the reference.\n${bank.join("\n")}`
        : null,
      buildOrderSummaryText(order),
      `View your order: ${orderUrl}`,
      contactLineText(),
    ]
      .filter(Boolean)
      .join("\n"),
  }
}

export function buildAdminOrderPlacedEmail(order: OrderEmailOrder) {
  const orderNumber = order.display_id ?? order.id
  const name = [
    order.shipping_address?.first_name,
    order.shipping_address?.last_name,
  ]
    .filter(Boolean)
    .join(" ")
  const paymentLabel = paymentMethodLabel(order)
  const isBank = paymentLabel === "Bank transfer"

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;">New order #${escapeHtml(
      String(orderNumber)
    )}</h1>
    <p style="margin:0 0 16px;line-height:1.5;">
      A new order was placed on the storefront.
      ${name ? `Customer: <strong>${escapeHtml(name)}</strong>.` : ""}
      ${
        order.email
          ? ` Email: ${escapeHtml(order.email)}.`
          : ""
      }
      ${
        order.shipping_address?.phone
          ? ` Phone: ${escapeHtml(order.shipping_address.phone)}.`
          : ""
      }
      Payment: <strong>${escapeHtml(paymentLabel)}</strong>.
      ${
        isBank
          ? " Check that the payment has arrived before you ship."
          : ""
      }
    </p>
    ${buildOrderSummaryHtml(order)}
    <p style="margin:16px 0;">
      <a href="${escapeHtml(adminUrl())}" style="display:inline-block;background:${accent()};color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;">Open admin</a>
    </p>
  `

  const subject = `New order #${orderNumber} — ${storeName()}`
  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      `New order #${orderNumber}`,
      name ? `Customer: ${name}` : null,
      order.email ? `Email: ${order.email}` : null,
      order.shipping_address?.phone
        ? `Phone: ${order.shipping_address.phone}`
        : null,
      buildOrderSummaryText(order),
      `Admin: ${adminUrl()}`,
    ]
      .filter(Boolean)
      .join("\n"),
  }
}
