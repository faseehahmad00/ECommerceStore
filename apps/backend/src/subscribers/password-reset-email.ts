import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SMTP_MODULE } from "../modules/smtp"
import type SmtpModuleService from "../modules/smtp/service"
import { recordEmailNotification } from "../workflows/smtp/record-email-notification"
import { buildPasswordResetEmail } from "../workflows/smtp/templates/password-reset"
import { adminUrl, loadStoreProfile, storefrontPage } from "../lib/store-profile"

function resetUrlForActor(actorType: string, email: string, token: string) {
  const query = `?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`
  return actorType === "customer"
    ? storefrontPage(`/account/reset-password${query}`)
    : `${adminUrl()}/reset-password${query}`
}

export default async function passwordResetEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{
  entity_id: string
  token: string
  actor_type: string
}>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
  await loadStoreProfile(container)

  const email = data.entity_id
  const actorType = data.actor_type || "customer"
  const template = `password-reset-${actorType}`

  try {
    const settings = await smtp.getSettings()
    if (!settings) {
      logger.warn(
        `Skipping password-reset email to ${email}; SMTP not configured`
      )
      return
    }

    const resetUrl = resetUrlForActor(actorType, email, data.token)
    const message = buildPasswordResetEmail({
      email,
      reset_url: resetUrl,
    })

    // Same SMTP + Redis queue path as order mail. Do not use the notification
    // provider for delivery: its isolated container cannot resolve the SMTP
    // module via getModuleInstance.
    const delivery = await smtp.sendEmail({
      to: email,
      subject: message.subject,
      html: message.html,
      text: message.text,
    })
    await recordEmailNotification(container, {
      to: email,
      template,
      subject: message.subject,
    })

    logger.info(
      `${delivery.queued ? "Queued" : "Sent"} password-reset email to ${email} (actor_type=${actorType})`
    )
  } catch (error) {
    logger.error(
      `auth.password_reset email failed for ${email}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    throw error
  }
}

export const config: SubscriberConfig = {
  event: "auth.password_reset",
}
