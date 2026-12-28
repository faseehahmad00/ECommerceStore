import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { POSTEX_MODULE } from "../../../../modules/postex"
import type PostexModuleService from "../../../../modules/postex/service"
import type { PostexSettingsInput } from "../../../../modules/postex/service"
import { upsertPostexSettingsWorkflow } from "../../../../workflows/postex/upsert-postex-settings"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)
  const settings = await postex.getSettings()
  res.json({ postex: settings })
}

export async function POST(
  req: AuthenticatedMedusaRequest<PostexSettingsInput>,
  res: MedusaResponse
) {
  const { result } = await upsertPostexSettingsWorkflow(req.scope).run({
    input: req.validatedBody,
  })
  res.json({ postex: result })
}
