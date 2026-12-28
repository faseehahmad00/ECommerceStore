import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { SMTP_MODULE } from "../../modules/smtp"
import type SmtpModuleService from "../../modules/smtp/service"
import type { SmtpSettingsInput } from "../../modules/smtp/service"

const updateSmtpSettingsStep = createStep(
  "update-smtp-settings",
  async (input: SmtpSettingsInput, { container }) => {
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    const settings = await smtp.upsertSettings(input)
    return new StepResponse(settings)
  }
)

export const updateSmtpSettingsWorkflow = createWorkflow(
  "update-smtp-settings",
  (input: SmtpSettingsInput) => {
    const settings = updateSmtpSettingsStep(input)
    return new WorkflowResponse(settings)
  }
)
