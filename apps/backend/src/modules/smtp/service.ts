import { storeName } from "../../lib/store-profile"
import { randomUUID } from "crypto"
import { MedusaError, MedusaService } from "@medusajs/framework/utils"
import nodemailer from "nodemailer"
import type SMTPTransport from "nodemailer/lib/smtp-transport"
import {
  completeQueuedEmail,
  deferQueuedEmail,
  enqueueEmail,
  takeQueuedEmails,
  type QueuedEmail,
} from "../../lib/email-queue"
import { getRedis } from "../../lib/redis"
import EmailSendLog from "./models/email-send-log"
import SmtpSettings from "./models/smtp-settings"
import { decryptSecret, encryptSecret } from "./utils/crypto"

export type SmtpSettingsInput = {
  host: string
  port: number
  username: string
  password?: string
  from_email: string
  from_name?: string
  secure?: boolean
  order_notification_email?: string | null
}

export type SmtpSettingsPublic = {
  id: string
  host: string
  port: number
  username: string
  from_email: string
  from_name: string
  secure: boolean
  order_notification_email: string | null
  has_password: boolean
  updated_at: string | Date
}

export type SendEmailInput = {
  to: string
  subject: string
  html: string
  text?: string
  /**
   * Wait before opening the SMTP connection (ms). Useful after checkout.
   * When Redis is configured this becomes a queue delay, not a blocked request.
   */
  initialDelayMs?: number
  /**
   * Send in this request and return the SMTP error.
   * Used by Admin → Email test. Transactional mail leaves this unset.
   */
  direct?: boolean
}

export type SendEmailResult = {
  queued: boolean
}

export type EmailQueueStats = {
  sent: number
  deferred: number
  dead: number
}

const CONNECTION_ERROR_PATTERN =
  /connection closed|econnreset|etimedout|econnrefused|socket closed|greeting never received|timeout|tls|handshake/i

class SmtpModuleService extends MedusaService({
  SmtpSettings,
  EmailSendLog,
}) {
  private queueDrain: Promise<EmailQueueStats> | null = null

  async getSettings(): Promise<SmtpSettingsPublic | null> {
    const [settings] = await this.listSmtpSettings({}, { take: 1 })
    if (!settings) {
      return null
    }
    return this.toPublic(settings)
  }

  async upsertSettings(input: SmtpSettingsInput): Promise<SmtpSettingsPublic> {
    const [existing] = await this.listSmtpSettings({}, { take: 1 })

    const password = input.password?.trim()
    if (!existing && !password) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "SMTP password is required when saving settings for the first time"
      )
    }

    const notificationEmail = input.order_notification_email?.trim() || null

    const data = {
      host: input.host.trim(),
      port: Number(input.port),
      username: input.username.trim(),
      from_email: input.from_email.trim(),
      from_name: (input.from_name || "").trim(),
      secure: Boolean(input.secure),
      order_notification_email: notificationEmail,
    }

    if (password) {
      Object.assign(data, {
        password_encrypted: encryptSecret(password),
      })
    } else if (existing) {
      Object.assign(data, {
        password_encrypted: existing.password_encrypted,
      })
    }

    if (existing) {
      const updated = await this.updateSmtpSettings({
        id: existing.id,
        ...data,
      })
      const record = Array.isArray(updated) ? updated[0] : updated
      return this.toPublic(record)
    }

    const created = await this.createSmtpSettings(data)
    const record = Array.isArray(created) ? created[0] : created
    return this.toPublic(record)
  }

  async hasBeenSent(sendKey: string): Promise<boolean> {
    const [log] = await this.listEmailSendLogs(
      { send_key: sendKey },
      { take: 1 }
    )
    return Boolean(log)
  }

  async markSent(sendKey: string): Promise<void> {
    const already = await this.hasBeenSent(sendKey)
    if (already) {
      return
    }
    await this.createEmailSendLogs({ send_key: sendKey })
  }

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    const redis = getRedis()
    if (!redis || input.direct) {
      await this.deliverEmail(input)
      return { queued: false }
    }

    const [settings] = await this.listSmtpSettings({}, { take: 1 })
    if (!settings) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "SMTP settings are not configured"
      )
    }

    const delay = input.initialDelayMs ?? 0
    const job: QueuedEmail = {
      id: randomUUID(),
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      attempts: 0,
      enqueuedAt: new Date().toISOString(),
      notBefore: delay > 0 ? Date.now() + delay : undefined,
    }
    await enqueueEmail(redis, job)

    const kick = () => {
      void this.processEmailQueue(5).catch(() => undefined)
    }
    if (delay > 0) {
      setTimeout(kick, delay)
    } else {
      kick()
    }
    return { queued: true }
  }

  /**
   * Sends queued mail. Safe to call from the request path and from the
   * minute cron: one drain runs at a time, and a crash leaves the message
   * in the processing list so the next drain can retry it.
   */
  async processEmailQueue(limit = 20): Promise<EmailQueueStats> {
    if (this.queueDrain) {
      return this.queueDrain
    }
    const run = this.drainEmailQueue(limit).finally(() => {
      this.queueDrain = null
    })
    this.queueDrain = run
    return run
  }

  private async drainEmailQueue(limit: number): Promise<EmailQueueStats> {
    const stats: EmailQueueStats = { sent: 0, deferred: 0, dead: 0 }
    const redis = getRedis()
    if (!redis) {
      return stats
    }

    const claimed = await takeQueuedEmails(redis, limit)
    for (const item of claimed) {
      try {
        await this.deliverEmail({
          to: item.job.to,
          subject: item.job.subject,
          html: item.job.html,
          text: item.job.text,
        })
        await completeQueuedEmail(redis, item)
        stats.sent += 1
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const outcome = await deferQueuedEmail(redis, item, message)
        if (outcome === "dead") {
          stats.dead += 1
        } else {
          stats.deferred += 1
        }
      }
    }
    return stats
  }

  private async deliverEmail(input: SendEmailInput): Promise<void> {
    const [settings] = await this.listSmtpSettings({}, { take: 1 })
    if (!settings) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "SMTP settings are not configured"
      )
    }

    if (input.direct && input.initialDelayMs && input.initialDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, input.initialDelayMs))
    }

    let lastError: unknown
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        await this.sendWithSettings(settings, input)
        return
      } catch (error) {
        lastError = error
        const message = error instanceof Error ? error.message : String(error)
        if (!CONNECTION_ERROR_PATTERN.test(message) || attempt === 4) {
          break
        }
        await new Promise((resolve) => setTimeout(resolve, attempt * 2500))
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new MedusaError(
          MedusaError.Types.UNEXPECTED_STATE,
          `Failed to send email: ${String(lastError)}`
        )
  }

  private async sendWithSettings(
    settings: {
      host: string
      port: number
      username: string
      password_encrypted: string
      from_email: string
      from_name: string
      secure: boolean
    },
    input: SendEmailInput
  ): Promise<void> {
    const password = decryptSecret(settings.password_encrypted)
    const port = Number(settings.port)
    const secure = Boolean(settings.secure) || port === 465

    const transportOptions: SMTPTransport.Options = {
      host: settings.host,
      port,
      secure,
      auth: {
        user: settings.username,
        pass: password,
      },
      pool: false,
      connectionTimeout: 45_000,
      greetingTimeout: 45_000,
      socketTimeout: 60_000,
      tls: {
        // Some hosted SMTP providers fail strict TLS version negotiation under load.
        rejectUnauthorized: true,
      },
    }

    const transporter = nodemailer.createTransport(transportOptions)

    try {
      const fromName = settings.from_name || storeName()
      const info = await transporter.sendMail({
        from: `"${fromName}" <${settings.from_email}>`,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      })
      const accepted = Array.isArray(info.accepted)
        ? info.accepted.join(", ")
        : String(info.accepted || "")
      const rejected = Array.isArray(info.rejected)
        ? info.rejected.join(", ")
        : String(info.rejected || "")
      if (rejected) {
        throw new MedusaError(
          MedusaError.Types.UNEXPECTED_STATE,
          `SMTP rejected recipient ${rejected} (accepted: ${accepted || "none"})`
        )
      }
    } finally {
      transporter.close()
    }
  }

  private toPublic(settings: {
    id: string
    host: string
    port: number
    username: string
    from_email: string
    from_name: string
    secure: boolean
    order_notification_email?: string | null
    password_encrypted?: string | null
    updated_at: string | Date
  }): SmtpSettingsPublic {
    return {
      id: settings.id,
      host: settings.host,
      port: Number(settings.port),
      username: settings.username,
      from_email: settings.from_email,
      from_name: settings.from_name,
      secure: Boolean(settings.secure),
      order_notification_email: settings.order_notification_email?.trim() || null,
      has_password: Boolean(settings.password_encrypted),
      updated_at: settings.updated_at,
    }
  }
}

export default SmtpModuleService
