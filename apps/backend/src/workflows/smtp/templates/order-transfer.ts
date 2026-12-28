import { storeName } from "../../../lib/store-profile"
import { accent, emailLayout, escapeHtml } from "./shared"

export function buildOrderTransferEmail(input: {
  order_number: string | number
  transfer_url: string
}) {
  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;font-family:Georgia,serif;color:#111827;">
      Add order #${escapeHtml(String(input.order_number))} to your account?
    </h1>
    <p style="margin:0 0 16px;line-height:1.55;color:#334155;">
      Hello,
      someone asked to connect order <strong>#${escapeHtml(String(input.order_number))}</strong>
      to a <strong>${escapeHtml(storeName())}</strong> account. If this was you, confirm below.
      Once connected, the order shows in your account and you can review the products in it.
    </p>
    <p style="margin:0 0 20px;">
      <a href="${escapeHtml(input.transfer_url)}" style="display:inline-block;background:${accent()};color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:600;">
        Review the request
      </a>
    </p>
    <p style="margin:0 0 16px;line-height:1.45;font-size:12px;word-break:break-all;color:${accent()};">
      ${escapeHtml(input.transfer_url)}
    </p>
    <p style="margin:0;line-height:1.55;font-size:13px;color:#64748b;">
      If you did not ask for this, decline it from the same page or ignore this email. Nothing changes unless you accept.
    </p>
  `
  const subject = `Connect order #${input.order_number} to your ${storeName()} account`
  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      subject,
      "",
      `Someone asked to connect order #${input.order_number} to a ${storeName()} account.`,
      "If this was you, open this link to accept or decline:",
      input.transfer_url,
      "",
      "If you did not ask for this, ignore this email. Nothing changes unless you accept.",
    ].join("\n"),
  }
}
