import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SMTP_MODULE } from "../modules/smtp"
import type SmtpModuleService from "../modules/smtp/service"

export default async function sendEmailQueueJob(container: MedusaContainer) {
  if (!process.env.REDIS_URL?.trim()) {
    return
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)

  try {
    const stats = await smtp.processEmailQueue(20)
    if (stats.sent || stats.deferred || stats.dead) {
      logger.info(
        `Email queue: sent=${stats.sent} deferred=${stats.deferred} dead=${stats.dead}`
      )
    }
  } catch (error) {
    logger.error(
      `Email queue drain failed: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }
}

export const config = {
  name: "send-email-queue",
  schedule: "* * * * *",
}
