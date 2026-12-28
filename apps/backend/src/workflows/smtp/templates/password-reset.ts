import { storeName } from "../../../lib/store-profile"
import { accent, emailLayout, escapeHtml } from "./shared"

export function buildPasswordResetEmail(input: {
  email: string
  reset_url: string
}) {
  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;font-family:Georgia,serif;color:#111827;">
      Reset your password
    </h1>
    <p style="margin:0 0 16px;line-height:1.55;color:#334155;">
      Hello,
      we received a request to reset the password for
      <strong>${escapeHtml(input.email)}</strong> at
      <strong>${escapeHtml(storeName())}</strong>.
    </p>
    <p style="margin:0 0 20px;">
      <a href="${escapeHtml(input.reset_url)}" style="display:inline-block;background:${accent()};color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:600;">
        Choose a new password
      </a>
    </p>
    <p style="margin:0 0 12px;line-height:1.55;font-size:13px;color:#64748b;">
      This link expires for your security. If the button does not work, copy and paste this URL into your browser:
    </p>
    <p style="margin:0 0 16px;line-height:1.45;font-size:12px;word-break:break-all;color:${accent()};">
      ${escapeHtml(input.reset_url)}
    </p>
    <p style="margin:0;line-height:1.55;font-size:13px;color:#64748b;">
      If you did not request a password reset, you can safely ignore this email — your password will stay the same.
    </p>
  `

  // Clear From display name is set by SMTP module; subject must not look like spam.
  const subject = `Password reset for your ${storeName()} account`
  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      `Password reset for ${storeName()}`,
      "",
      `We received a request to reset the password for ${input.email}.`,
      `Open this link to choose a new password:`,
      input.reset_url,
      "",
      "If you did not request this, ignore this email.",
    ].join("\n"),
  }
}
