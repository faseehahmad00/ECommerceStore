import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SMTP_MODULE } from "../modules/smtp"
import type SmtpModuleService from "../modules/smtp/service"
import { buildWelcomeEmail } from "../workflows/smtp/templates/welcome"
import { loadStoreProfile } from "../lib/store-profile"

export default async function customerWelcomeEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
  await loadStoreProfile(container)

  try {
    const settings = await smtp.getSettings()
    if (!settings) {
      return
    }

    const { data: customers } = await query.graph({
      entity: "customer",
      fields: ["id", "email", "first_name", "has_account"],
      filters: { id: data.id },
    })

    const customer = customers?.[0] as
      | {
          id: string
          email?: string | null
          first_name?: string | null
          has_account?: boolean | null
        }
      | undefined

    if (!customer?.has_account || !customer.email) {
      return
    }

    const sendKey = `welcome:${customer.id}`
    if (await smtp.hasBeenSent(sendKey)) {
      return
    }

    const email = buildWelcomeEmail({
      first_name: customer.first_name,
      email: customer.email,
    })
    const delivery = await smtp.sendEmail({
      to: customer.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })
    await smtp.markSent(sendKey)
    logger.info(
      `${delivery.queued ? "Queued" : "Sent"} welcome email to ${customer.email}`
    )
  } catch (error) {
    logger.error(
      `customer.created welcome email failed for ${data.id}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    throw error
  }
}

export const config: SubscriberConfig = {
  event: "customer.created",
}
