import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { SMTP_MODULE } from "../../modules/smtp"
import type SmtpModuleService from "../../modules/smtp/service"
import { emailLayout } from "./templates/shared"
import { loadStoreProfile, storeName } from "../../lib/store-profile"

type SendTestEmailInput = {
  to: string
}

const sendTestEmailStep = createStep(
  "send-test-email",
  async (input: SendTestEmailInput, { container }) => {
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    await loadStoreProfile(container)
    const subject = `${storeName()} — SMTP test email`
    const html = emailLayout(
      subject,
      `<h1 style="margin:0 0 12px;font-size:22px;">SMTP test successful</h1>
       <p style="margin:0;line-height:1.5;">
         This confirms your SMTP settings for ${storeName()} are working.
       </p>`
    )

    await smtp.sendEmail({
      to: input.to,
      subject,
      html,
      text: `SMTP test successful for ${storeName()}.`,
      direct: true,
    })

    return new StepResponse({ sent: true, to: input.to })
  }
)

export const sendTestEmailWorkflow = createWorkflow(
  "send-test-email",
  (input: SendTestEmailInput) => {
    const result = sendTestEmailStep(input)
    return new WorkflowResponse(result)
  }
)
