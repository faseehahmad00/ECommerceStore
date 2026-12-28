import { storefrontPage, storeName } from "../../../lib/store-profile"
import { accent, emailLayout, escapeHtml } from "./shared"

export type ReviewRequestItem = { title: string; handle: string }

export function buildReviewRequestEmail(input: {
  first_name?: string | null
  order_number: string | number
  items: ReviewRequestItem[]
}) {
  const reviewUrl = (handle: string) => `${storefrontPage(`/products/${handle}`)}#reviews`
  const greeting = input.first_name ? `Hello ${input.first_name},` : "Hello,"
  const links = input.items
    .map(
      (item) =>
        `<li style="margin:0 0 8px;"><a href="${escapeHtml(reviewUrl(item.handle))}" style="color:${accent()};">${escapeHtml(item.title)}</a></li>`
    )
    .join("")
  const subject = `How was your order #${input.order_number}? — ${storeName()}`
  const body = `
    <p style="margin:0 0 12px;line-height:1.5;">${escapeHtml(greeting)}</p>
    <p style="margin:0 0 12px;line-height:1.5;">
      Your order #${escapeHtml(String(input.order_number))} was delivered a few days ago. If you have a minute,
      a short review helps other customers choose the right product.
    </p>
    <ul style="margin:0 0 16px;padding-left:20px;">${links}</ul>
    <p style="margin:0 0 12px;line-height:1.5;color:#555;">
      Sign in with the email you ordered with, then use "Write a review" on the product page.
      Reviews are checked before they appear.
    </p>
  `
  const text = [
    greeting,
    "",
    `Your order #${input.order_number} was delivered a few days ago. A short review helps other customers:`,
    ...input.items.map((item) => `- ${item.title}: ${reviewUrl(item.handle)}`),
    "",
    "Sign in with the email you ordered with, then use \"Write a review\" on the product page.",
  ].join("\n")
  return { subject, html: emailLayout(subject, body), text }
}
