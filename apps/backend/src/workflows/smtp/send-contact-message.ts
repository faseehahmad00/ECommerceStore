import { MedusaError } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { loadStoreProfile, orderNotificationEmail, storeName } from "../../lib/store-profile"
import { SMTP_MODULE } from "../../modules/smtp"
import type SmtpModuleService from "../../modules/smtp/service"
import { emailLayout, escapeHtml } from "./templates/shared"

type ContactMessage = {
  name: string
  contact: string
  message: string
}

const sendContactMessageStep = createStep(
  "send-contact-message",
  async (input: ContactMessage, { container }) => {
    const { contact } = await loadStoreProfile(container)
    const to = contact.email || orderNotificationEmail()
    if (!to) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "The store has no email address yet. Add one in Store Front Assets."
      )
    }
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    const subject = `${storeName()}: message from ${input.name.replace(/\s+/g, " ")}`
    await smtp.sendEmail({
      to,
      subject,
      html: emailLayout(
        subject,
        `<p style="margin:0 0 8px;"><strong>Name:</strong> ${escapeHtml(input.name)}</p>
         <p style="margin:0 0 16px;"><strong>Email or phone:</strong> ${escapeHtml(input.contact)}</p>
         <p style="margin:0;line-height:1.5;white-space:pre-line;">${escapeHtml(input.message)}</p>`
      ),
      text: `Name: ${input.name}\nEmail or phone: ${input.contact}\n\n${input.message}`,
    })
    return new StepResponse({ sent: true })
  }
)

export const sendContactMessageWorkflow = createWorkflow(
  "send-contact-message",
  (input: ContactMessage) => new WorkflowResponse(sendContactMessageStep(input))
)
