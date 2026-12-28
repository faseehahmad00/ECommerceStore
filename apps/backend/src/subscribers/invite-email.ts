import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { SMTP_MODULE } from "../modules/smtp"
import type SmtpModuleService from "../modules/smtp/service"
import { recordEmailNotification } from "../workflows/smtp/record-email-notification"
import { buildInviteEmail } from "../workflows/smtp/templates/invite"
import { adminUrl, loadStoreProfile } from "../lib/store-profile"

export async function sendInviteEmail(
  container: MedusaContainer,
  inviteId: string,
  reason: "created" | "resent"
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
  await loadStoreProfile(container)

  const settings = await smtp.getSettings()
  if (!settings) {
    logger.warn(`Skipping invite email for ${inviteId}; SMTP not configured`)
    return
  }

  const { data: invites } = await query.graph({
    entity: "invite",
    fields: ["id", "email", "token"],
    filters: { id: inviteId },
  })

  const invite = invites?.[0] as
    | { id: string; email?: string | null; token?: string | null }
    | undefined

  if (!invite?.email || !invite.token) {
    logger.warn(`Invite ${inviteId} missing email or token; skip email`)
    return
  }

  const inviteUrl = `${adminUrl()}/invite?token=${encodeURIComponent(invite.token)}`

  const message = buildInviteEmail({
    email: invite.email,
    invite_url: inviteUrl,
  })
  const template = `admin-invite-${reason}`

  const delivery = await smtp.sendEmail({
    to: invite.email,
    subject: message.subject,
    html: message.html,
    text: message.text,
  })
  await recordEmailNotification(container, {
    to: invite.email,
    template,
    subject: message.subject,
  })

  logger.info(
    `${delivery.queued ? "Queued" : "Sent"} invite (${reason}) email to ${invite.email} for ${invite.id}`
  )
}

export default async function inviteCreatedEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    await sendInviteEmail(container, data.id, "created")
  } catch (error) {
    logger.error(
      `invite.created email failed for ${data.id}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    throw error
  }
}

export const config: SubscriberConfig = {
  event: "invite.created",
}
