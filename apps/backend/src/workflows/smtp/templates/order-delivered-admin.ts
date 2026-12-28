import { adminUrl, storeName } from "../../../lib/store-profile"
import {
  accent,
  buildOrderSummaryHtml,
  buildOrderSummaryText,
  buildTrackingHtml,
  buildTrackingText,
  emailLayout,
  escapeHtml,
  type OrderEmailOrder,
  type TrackingInfo,
} from "./shared"

type AdminOrderDeliveredEmailInput = {
  order: OrderEmailOrder
  tracking?: TrackingInfo[]
  postex_status?: string | null
}

export function buildAdminOrderDeliveredEmail({
  order,
  tracking = [],
  postex_status,
}: AdminOrderDeliveredEmailInput) {
  const orderNumber = order.display_id ?? order.id
  const orderAdminUrl = `${adminUrl()}/orders/${order.id}`
  const name = [
    order.shipping_address?.first_name,
    order.shipping_address?.last_name,
  ]
    .filter(Boolean)
    .join(" ")
  const statusLabel = postex_status?.trim() || "Delivered"

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;">Order #${escapeHtml(
      String(orderNumber)
    )} delivered</h1>
    <p style="margin:0 0 16px;line-height:1.5;">
      The courier reported this order as <strong>${escapeHtml(statusLabel)}</strong>.
      ${name ? ` Customer: <strong>${escapeHtml(name)}</strong>.` : ""}
      ${
        order.shipping_address?.phone
          ? ` Phone: ${escapeHtml(order.shipping_address.phone)}.`
          : ""
      }
    </p>
    ${buildTrackingHtml(tracking)}
    ${buildOrderSummaryHtml(order)}
    <p style="margin:16px 0;">
      <a href="${escapeHtml(orderAdminUrl)}" style="display:inline-block;background:${accent()};color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;">Open order in admin</a>
    </p>
  `

  const subject = `Order #${orderNumber} delivered — ${storeName()}`
  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      `Order #${orderNumber} delivered (${statusLabel}).`,
      name ? `Customer: ${name}` : null,
      order.shipping_address?.phone
        ? `Phone: ${order.shipping_address.phone}`
        : null,
      buildTrackingText(tracking),
      buildOrderSummaryText(order),
      `Admin: ${orderAdminUrl}`,
    ]
      .filter(Boolean)
      .join("\n"),
  }
}
