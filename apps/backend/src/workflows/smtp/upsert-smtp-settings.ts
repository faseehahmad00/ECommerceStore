import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { SMTP_MODULE } from "../../modules/smtp"
import type SmtpModuleService from "../../modules/smtp/service"
import type { SmtpSettingsInput } from "../../modules/smtp/service"

const upsertSmtpSettingsStep = createStep(
  "upsert-smtp-settings",
  async (input: SmtpSettingsInput, { container }) => {
    const smtp: SmtpModuleService = container.resolve(SMTP_MODULE)
    const settings = await smtp.upsertSettings(input)
    return new StepResponse(settings)
  }
)

export const upsertSmtpSettingsWorkflow = createWorkflow(
  "upsert-smtp-settings",
  (input: SmtpSettingsInput) => {
    const settings = upsertSmtpSettingsStep(input)
    return new WorkflowResponse(settings)
  }
)
