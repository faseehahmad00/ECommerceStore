import { promotionDisplayLabel } from "../../../lib/bank-transfer"
import { mintOrderConfirmToken } from "../../../lib/order-confirm-token"
import {
  absoluteAssetUrl,
  storeAddress,
  storeCurrency,
  storefrontPage,
  storefrontUrl,
  storeLocale,
  storeName,
  storeProfile,
  storeTimezone,
} from "../../../lib/store-profile"

export type MoneyAmount =
  | number
  | string
  | {
      numeric?: number | string | null
      value?: number | string | null
      raw?: { value?: number | string | null } | null
      toJSON?: () => unknown
      valueOf?: () => unknown
    }
  | null
  | undefined

export type OrderEmailOrder = {
  id: string
  display_id?: number | string | null
  email?: string | null
  currency_code?: string | null
  created_at?: string | Date | null
  item_subtotal?: MoneyAmount
  item_total?: MoneyAmount
  shipping_subtotal?: MoneyAmount
  shipping_total?: MoneyAmount
  discount_total?: MoneyAmount
  discount_subtotal?: MoneyAmount
  tax_total?: MoneyAmount
  total?: MoneyAmount
  summary?: {
    item_total?: MoneyAmount
    shipping_total?: MoneyAmount
    discount_total?: MoneyAmount
    tax_total?: MoneyAmount
    total?: MoneyAmount
    [key: string]: unknown
  } | null
  shipping_address?: {
    first_name?: string | null
    last_name?: string | null
    address_1?: string | null
    address_2?: string | null
    city?: string | null
    province?: string | null
    postal_code?: string | null
    country_code?: string | null
    phone?: string | null
  } | null
  items?: Array<{
    title?: string | null
    product_title?: string | null
    variant_title?: string | null
    quantity?: number | null
    unit_price?: MoneyAmount
    subtotal?: MoneyAmount
    total?: MoneyAmount
    raw_total?: MoneyAmount
    raw_unit_price?: MoneyAmount
    tax_lines?: Array<{
      rate?: number | null
      code?: string | null
      description?: string | null
    }> | null
  }> | null
  shipping_methods?: Array<{
    tax_lines?: Array<{
      rate?: number | null
      code?: string | null
      description?: string | null
    }> | null
  }> | null
  payment_collections?: Array<{
    payment_sessions?: Array<{ provider_id?: string | null }> | null
  }> | null
  promotions?: Array<{ code?: string | null }> | null
  metadata?: Record<string, unknown> | null
}

export type TrackingInfo = {
  tracking_number?: string | null
  tracking_url?: string | null
  label_url?: string | null
  courier?: string | null
}

/** Coerce Medusa BigNumber / raw money values to a finite number. */
export function toAmount(amount: MoneyAmount): number {
  if (amount == null) {
    return 0
  }
  if (typeof amount === "number") {
    return Number.isFinite(amount) ? amount : 0
  }
  if (typeof amount === "string") {
    const parsed = Number(amount)
    return Number.isFinite(parsed) ? parsed : 0
  }
  if (typeof amount === "object") {
    if (typeof amount.numeric === "number" || typeof amount.numeric === "string") {
      return toAmount(amount.numeric)
    }
    if (amount.raw && (typeof amount.raw.value === "number" || typeof amount.raw.value === "string")) {
      return toAmount(amount.raw.value)
    }
    if (typeof amount.value === "number" || typeof amount.value === "string") {
      return toAmount(amount.value)
    }
    if (typeof amount.toJSON === "function") {
      const json = amount.toJSON()
      if (json !== amount) {
        return toAmount(json as MoneyAmount)
      }
    }
    if (typeof amount.valueOf === "function") {
      const value = amount.valueOf()
      if (value !== amount) {
        return toAmount(value as MoneyAmount)
      }
    }
  }
  return 0
}

export function formatMoney(amount: MoneyAmount, currencyCode: string) {
  const value = toAmount(amount)
  const code = (currencyCode || storeCurrency()).toUpperCase()
  try {
    return new Intl.NumberFormat(storeLocale(), {
      style: "currency",
      currency: code,
    }).format(value)
  } catch {
    return `${value.toFixed(2)} ${code}`
  }
}

export function formatOrderDateTime(value?: string | Date | null) {
  if (!value) {
    return "—"
  }
  try {
    return new Intl.DateTimeFormat(storeLocale(), {
      timeZone: storeTimezone(),
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value))
  } catch {
    return String(value)
  }
}

export function escapeHtml(value: string | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

/** Main colour from Store Front Assets, for buttons and links. */
export const accent = () => storeProfile().theme.primary

/** How customers can reach the store, from Store Front Assets. */
function contactOptions() {
  const { phones, whatsapp, email } = storeProfile().contact
  return [
    phones.length ? `call ${phones.join(" / ")}` : null,
    whatsapp.length ? `WhatsApp ${whatsapp.join(" / ")}` : null,
    email ? `email ${email}` : null,
  ].filter((option): option is string => Boolean(option))
}

export function contactLineText() {
  const options = contactOptions()
  return options.length ? `Questions? You can ${options.join(" or ")}.` : "Questions? Reply to this email."
}

export const contactLineHtml = () =>
  `<p style="margin:16px 0 0;line-height:1.5;">${escapeHtml(contactLineText())}</p>`

/** Bank details from Store Front Assets, one per line. */
export function bankTransferLines(): string[] {
  const { checkout } = storeProfile()
  return [
    checkout.bank_name,
    checkout.account_title ? `Account name: ${checkout.account_title}` : "",
    checkout.account_number ? `Account number: ${checkout.account_number}` : "",
    checkout.iban ? `IBAN: ${checkout.iban}` : "",
    checkout.bank_instructions,
  ].filter(Boolean)
}

export function emailLayout(title: string, bodyHtml: string) {
  const { logos, contact } = storeProfile()
  const logo = logos.email || logos.header
  const header = logo
    ? `<img src="${escapeHtml(absoluteAssetUrl(logo))}" alt="${escapeHtml(storeName())}" height="48" style="display:block;height:48px;max-width:100%;width:auto;border:0;" />`
    : `<span style="font-size:22px;font-weight:bold;color:#111827;">${escapeHtml(storeName())}</span>`
  const footer = [
    storeAddress(),
    contact.phones.length ? `Phone: ${contact.phones.join(" · ")}` : "",
    contact.whatsapp.length ? `WhatsApp: ${contact.whatsapp.join(" · ")}` : "",
    contact.email ? `Email: ${contact.email}` : "",
  ]
    .filter(Boolean)
    .map((line) => `<div>${escapeHtml(line)}</div>`)
    .join("")
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f6f6;font-family:Arial,Helvetica,sans-serif;color:#111;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f6f6;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background:#ffffff;padding:20px 24px;border-bottom:3px solid ${accent()};">
                <a href="${escapeHtml(storefrontUrl())}" style="text-decoration:none;">
                  ${header}
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px 24px;border-top:1px solid #eee;font-size:13px;color:#555;line-height:1.5;">
                ${footer || escapeHtml(storeName())}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

export function formatAddress(address?: OrderEmailOrder["shipping_address"]) {
  if (!address) {
    return "—"
  }
  const name = [address.first_name, address.last_name].filter(Boolean).join(" ")
  const lines = [
    name,
    address.address_1,
    address.address_2,
    [address.city, address.province, address.postal_code].filter(Boolean).join(", "),
    address.country_code ? String(address.country_code).toUpperCase() : null,
    address.phone ? `Phone: ${address.phone}` : null,
  ].filter(Boolean)
  return lines.map((line) => escapeHtml(String(line))).join("<br />")
}

export function paymentMethodLabel(order: OrderEmailOrder | null) {
  const metaMethod = order?.metadata?.payment_method
  if (metaMethod === "bank_transfer") {
    return "Bank transfer"
  }
  const providerId =
    order?.payment_collections?.[0]?.payment_sessions?.[0]?.provider_id || ""
  if (providerId.includes("system_default") || !providerId) {
    return "Cash on Delivery"
  }
  return providerId
}

function itemLineTotal(item: NonNullable<OrderEmailOrder["items"]>[number]) {
  // Prefer ex-tax line amounts; tax is shown separately in the order summary.
  const subtotal = toAmount(item.subtotal)
  if (subtotal > 0) {
    return subtotal
  }
  const unit = toAmount(item.unit_price) || toAmount(item.raw_unit_price)
  const qty = item.quantity ?? 0
  if (unit > 0 && qty > 0) {
    return unit * qty
  }
  return toAmount(item.total) || toAmount(item.raw_total)
}

function orderAmounts(order: OrderEmailOrder) {
  const summary = order.summary
  return {
    itemSubtotal:
      toAmount(order.item_subtotal) ||
      toAmount(order.item_total) ||
      toAmount(summary?.item_total),
    // Prefer ex-tax shipping because tax has its own line.
    shipping:
      toAmount(order.shipping_subtotal) ||
      toAmount(order.shipping_total) ||
      toAmount(summary?.shipping_total),
    discount:
      toAmount(order.discount_total) ||
      toAmount(order.discount_subtotal) ||
      toAmount(summary?.discount_total),
    tax: toAmount(order.tax_total) || toAmount(summary?.tax_total),
    total: toAmount(order.total) || toAmount(summary?.total),
  }
}

function orderTaxRate(order: OrderEmailOrder): number | null {
  const lines = [
    ...(order.items || []).flatMap((item) => item.tax_lines || []),
    ...(order.shipping_methods || []).flatMap((method) => method.tax_lines || []),
  ]
  for (const line of lines) {
    if (typeof line.rate === "number" && Number.isFinite(line.rate)) {
      return line.rate
    }
  }
  return null
}

function taxLabel(order: OrderEmailOrder): string {
  const rate = orderTaxRate(order)
  if (typeof rate === "number" && rate > 0) {
    const pretty = Number.isInteger(rate) ? String(rate) : String(rate)
    return `Tax (${pretty}%)`
  }
  return "Tax"
}

export function buildOrderSummaryHtml(order: OrderEmailOrder) {
  const currency = order.currency_code || storeCurrency()
  const orderNumber = order.display_id ?? order.id
  const orderDate = formatOrderDateTime(order.created_at)
  const promoCodes = (order.promotions || [])
    .map((p) => p.code)
    .filter(Boolean)
    .map((code) => promotionDisplayLabel(code))
    .join(", ")
  const amounts = orderAmounts(order)
  const items = order.items || []
  const itemsSum = items.reduce((sum, item) => sum + itemLineTotal(item), 0)
  const itemSubtotal = amounts.itemSubtotal || itemsSum
  const shipping = amounts.shipping
  const discount = amounts.discount
  const tax = amounts.tax
  const total =
    amounts.total || itemSubtotal + shipping + tax - discount

  const itemsHtml = items
    .map((item) => {
      const title = item.product_title || item.title || "Item"
      const variant = item.variant_title ? ` (${item.variant_title})` : ""
      const qty = item.quantity ?? 0
      const lineTotal = formatMoney(itemLineTotal(item), currency)
      return `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(title)}${escapeHtml(variant)}</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center;">${qty}</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${escapeHtml(lineTotal)}</td>
      </tr>`
    })
    .join("")

  // No "View your order" link here — callers add a single CTA (avoids duplicate
  // account deep-links that fail for guests).
  return `
    <p style="margin:0 0 8px;"><strong>Order number:</strong> ${escapeHtml(String(orderNumber))}</p>
    <p style="margin:0 0 16px;"><strong>Order date:</strong> ${escapeHtml(orderDate)}</p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 16px;font-size:14px;">
      <thead>
        <tr>
          <th align="left" style="padding:8px 0;border-bottom:2px solid #ddd;">Item</th>
          <th style="padding:8px 0;border-bottom:2px solid #ddd;">Qty</th>
          <th align="right" style="padding:8px 0;border-bottom:2px solid #ddd;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml || `<tr><td colspan="3" style="padding:8px 0;">No items</td></tr>`}
      </tbody>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 16px;font-size:14px;">
      <tr>
        <td style="padding:4px 0;">Subtotal</td>
        <td style="padding:4px 0;text-align:right;">${escapeHtml(formatMoney(itemSubtotal, currency))}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">Shipping</td>
        <td style="padding:4px 0;text-align:right;">${escapeHtml(formatMoney(shipping, currency))}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">Discount</td>
        <td style="padding:4px 0;text-align:right;">${escapeHtml(formatMoney(discount, currency))}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">${escapeHtml(taxLabel(order))}</td>
        <td style="padding:4px 0;text-align:right;">${escapeHtml(formatMoney(tax, currency))}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;font-weight:bold;border-top:1px solid #ddd;">Total</td>
        <td style="padding:8px 0;text-align:right;font-weight:bold;border-top:1px solid #ddd;">${escapeHtml(formatMoney(total, currency))}</td>
      </tr>
    </table>

    <p style="margin:0 0 8px;"><strong>Payment method:</strong> ${escapeHtml(paymentMethodLabel(order))}</p>
    ${
      promoCodes
        ? `<p style="margin:0 0 8px;"><strong>Voucher:</strong> ${escapeHtml(promoCodes)}</p>`
        : ""
    }
    <p style="margin:0 0 8px;"><strong>Shipping address</strong></p>
    <p style="margin:0 0 12px;line-height:1.5;">${formatAddress(order.shipping_address)}</p>
  `
}

export function buildOrderSummaryText(order: OrderEmailOrder) {
  const currency = order.currency_code || storeCurrency()
  const orderNumber = order.display_id ?? order.id
  const orderDate = formatOrderDateTime(order.created_at)
  const promoCodes = (order.promotions || [])
    .map((p) => p.code)
    .filter(Boolean)
    .map((code) => promotionDisplayLabel(code))
    .join(", ")
  const amounts = orderAmounts(order)
  const items = order.items || []
  const itemsSum = items.reduce((sum, item) => sum + itemLineTotal(item), 0)
  const itemSubtotal = amounts.itemSubtotal || itemsSum
  const shipping = amounts.shipping
  const discount = amounts.discount
  const tax = amounts.tax
  const total =
    amounts.total || itemSubtotal + shipping + tax - discount
  const itemLines = items.map((item) => {
    const title = item.product_title || item.title || "Item"
    const variant = item.variant_title ? ` (${item.variant_title})` : ""
    return `- ${title}${variant} x${item.quantity ?? 0}: ${formatMoney(itemLineTotal(item), currency)}`
  })

  return [
    `Order number: ${orderNumber}`,
    `Order date: ${orderDate}`,
    ...itemLines,
    `Subtotal: ${formatMoney(itemSubtotal, currency)}`,
    `Shipping: ${formatMoney(shipping, currency)}`,
    `Discount: ${formatMoney(discount, currency)}`,
    `${taxLabel(order)}: ${formatMoney(tax, currency)}`,
    `Total: ${formatMoney(total, currency)}`,
    `Payment method: ${paymentMethodLabel(order)}`,
    promoCodes ? `Voucher: ${promoCodes}` : null,
  ]
    .filter(Boolean)
    .join("\n")
}

/**
 * Guest-safe confirmation URL with a minted order-confirm token.
 * Prefer this over /account/orders/details which requires login.
 */
export function buildGuestOrderConfirmUrl(orderId: string): string {
  // Mint must use the same ORDER_CONFIRM_SECRET as the API verifier.
  const token = mintOrderConfirmToken(orderId)
  // Keep token in a single query param; do not HTML-encode here (callers escape).
  return storefrontPage(
    `/order/${encodeURIComponent(orderId)}/confirmed?token=${encodeURIComponent(token)}`
  )
}

export function buildTrackingHtml(tracking: TrackingInfo[]) {
  const entries = tracking.filter(
    (item) => item.tracking_number || item.tracking_url
  )
  if (!entries.length) {
    return ""
  }

  const rows = entries
    .map((item) => {
      const courier = item.courier ? escapeHtml(item.courier) : "Courier"
      const number = item.tracking_number
        ? escapeHtml(item.tracking_number)
        : "—"
      const trackingUrl = item.tracking_url?.trim()
      const trackingLink = trackingUrl
        ? `<a href="${escapeHtml(trackingUrl)}" style="color:${accent()};">Track your parcel</a>`
        : "—"
      return `<tr>
        <td style="padding:6px 0;border-bottom:1px solid #eee;">${courier}</td>
        <td style="padding:6px 0;border-bottom:1px solid #eee;">${number}</td>
        <td style="padding:6px 0;border-bottom:1px solid #eee;">${trackingLink}</td>
      </tr>`
    })
    .join("")

  return `
    <p style="margin:16px 0 8px;"><strong>Tracking</strong></p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 16px;font-size:14px;">
      <thead>
        <tr>
          <th align="left" style="padding:6px 0;border-bottom:2px solid #ddd;">Courier</th>
          <th align="left" style="padding:6px 0;border-bottom:2px solid #ddd;">Tracking number</th>
          <th align="left" style="padding:6px 0;border-bottom:2px solid #ddd;">Track</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `
}

export function buildTrackingText(tracking: TrackingInfo[]) {
  const entries = tracking.filter(
    (item) => item.tracking_number || item.tracking_url
  )
  if (!entries.length) {
    return null
  }
  return [
    "Tracking:",
    ...entries.map((item) => {
      const courier = item.courier?.trim() || "Courier"
      const number = item.tracking_number?.trim() || "—"
      const link = item.tracking_url?.trim() || ""
      return link
        ? `- ${courier} · ${number} · ${link}`
        : `- ${courier} · ${number}`
    }),
  ].join("\n")
}
