import { storeName } from "../../../lib/store-profile"
import { accent, emailLayout, escapeHtml } from "./shared"

export function buildInviteEmail(input: {
  email: string
  invite_url: string
}) {
  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;font-family:Georgia,serif;color:#111827;">
      You're invited
    </h1>
    <p style="margin:0 0 16px;line-height:1.55;color:#334155;">
      Hello,
      you have been invited to join the
      <strong>${escapeHtml(storeName())}</strong> admin team.
    </p>
    <p style="margin:0 0 20px;">
      <a href="${escapeHtml(input.invite_url)}" style="display:inline-block;background:${accent()};color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:600;">
        Accept invitation
      </a>
    </p>
    <p style="margin:0 0 12px;line-height:1.55;font-size:13px;color:#64748b;">
      If the button does not work, copy and paste this URL into your browser:
    </p>
    <p style="margin:0 0 16px;line-height:1.45;font-size:12px;word-break:break-all;color:${accent()};">
      ${escapeHtml(input.invite_url)}
    </p>
    <p style="margin:0;line-height:1.55;font-size:13px;color:#64748b;">
      If you were not expecting this invite, you can ignore this email.
    </p>
  `

  const subject = `Admin invite — ${storeName()}`
  return {
    subject,
    html: emailLayout(subject, body),
    text: [
      `Admin invite — ${storeName()}`,
      "",
      `You have been invited to the ${storeName()} admin team.`,
      `Accept here: ${input.invite_url}`,
      "",
      "If you were not expecting this, ignore this email.",
    ].join("\n"),
  }
}
