import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { SMTP_MODULE } from "../../../modules/smtp"
import type SmtpModuleService from "../../../modules/smtp/service"
import type { SmtpSettingsInput } from "../../../modules/smtp/service"
import { upsertSmtpSettingsWorkflow } from "../../../workflows/smtp/upsert-smtp-settings"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const smtp: SmtpModuleService = req.scope.resolve(SMTP_MODULE)
  const settings = await smtp.getSettings()
  res.json({ smtp: settings })
}

export async function POST(
  req: AuthenticatedMedusaRequest<SmtpSettingsInput>,
  res: MedusaResponse
) {
  const { result } = await upsertSmtpSettingsWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.json({ smtp: result })
}
