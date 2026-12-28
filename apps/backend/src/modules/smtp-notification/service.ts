import type {
  Logger,
  ProviderSendNotificationDTO,
  ProviderSendNotificationResultsDTO,
} from "@medusajs/framework/types"
import {
  AbstractNotificationProviderService,
  MedusaError,
} from "@medusajs/framework/utils"
import { MedusaModule } from "@medusajs/framework/modules-sdk"
import { SMTP_MODULE } from "../smtp"
import type SmtpModuleService from "../smtp/service"

type InjectedDependencies = {
  logger: Logger
  smtp?: SmtpModuleService
}

/**
 * Notification provider for the `email` channel.
 * Delivers via the SMTP module (Admin → Email settings). Audit-only
 * notifications without HTML/text content are recorded but not re-sent.
 */
class SmtpNotificationProviderService extends AbstractNotificationProviderService {
  static identifier = "notification-smtp"

  protected logger_: Logger
  protected smtp_: SmtpModuleService | undefined

  constructor({ logger, smtp }: InjectedDependencies) {
    super()
    this.logger_ = logger
    this.smtp_ = smtp
  }

  private resolveSmtp(): SmtpModuleService {
    if (this.smtp_?.sendEmail) {
      return this.smtp_
    }
    const fromRegistry = MedusaModule.getModuleInstance(SMTP_MODULE) as
      | SmtpModuleService
      | undefined
    if (fromRegistry?.sendEmail) {
      return fromRegistry
    }
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "SMTP module is not available; configure Admin → Email settings"
    )
  }

  async send(
    notification: ProviderSendNotificationDTO
  ): Promise<ProviderSendNotificationResultsDTO> {
    if (!notification?.to) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "No notification recipient provided"
      )
    }

    const subject =
      notification.content?.subject?.trim() ||
      (typeof notification.data?.subject === "string"
        ? notification.data.subject.trim()
        : "") ||
      notification.template ||
      "Notification"

    const html =
      notification.content?.html ||
      (typeof notification.data?.html === "string"
        ? notification.data.html
        : undefined)

    const text =
      notification.content?.text ||
      (typeof notification.data?.text === "string"
        ? notification.data.text
        : undefined)

    // Subscribers that already sent via smtp.sendEmail only record an admin
    // feed entry (template + metadata, no body). Do not send again.
    if (!html && !text) {
      this.logger_.info(
        `SMTP notification recorded (no body) template=${notification.template} to=${notification.to}`
      )
      return {}
    }

    const smtp = this.resolveSmtp()
    const delivery = await smtp.sendEmail({
      to: notification.to,
      subject,
      html: html || text || "",
      text,
    })

    this.logger_.info(
      `${delivery.queued ? "Queued" : "Sent"} SMTP notification template=${notification.template} to=${notification.to}`
    )
    return {}
  }
}

export default SmtpNotificationProviderService
