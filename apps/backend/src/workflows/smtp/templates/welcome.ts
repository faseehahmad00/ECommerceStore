import { storefrontPage, storeName } from "../../../lib/store-profile"
import { contactLineHtml, contactLineText, emailLayout, escapeHtml } from "./shared"

export function buildWelcomeEmail(input: {
  first_name?: string | null
  email: string
}) {
  const name = input.first_name?.trim()
  const ordersUrl = storefrontPage("/account/orders")

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;">Welcome to ${escapeHtml(
      storeName()
    )}</h1>
    <p style="margin:0 0 16px;line-height:1.5;">
      Hello${name ? ` ${escapeHtml(name)}` : ""},
      thank you for creating an account.
    </p>
    <p style="margin:0 0 16px;line-height:1.5;">
      You can track orders anytime from
      <a href="${escapeHtml(ordersUrl)}">My orders</a>.
    </p>
    ${contactLineHtml()}
  `

  const subject = `Welcome to ${storeName()}`
  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      `Hello${name ? ` ${name}` : ""},`,
      `Welcome to ${storeName()}.`,
      `My orders: ${ordersUrl}`,
      contactLineText(),
    ].join("\n"),
  }
}
