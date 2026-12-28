import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { SOCIAL_MEDIA_MODULE } from "../../../../../modules/social-media"
import type SocialMediaModuleService from "../../../../../modules/social-media/service"
import {
  deleteSocialTemplateWorkflow,
  updateSocialTemplateWorkflow,
} from "../../../../../workflows/social-media/templates"
import type { PostAdminSocialTemplateUpdate } from "../../validators"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const social: SocialMediaModuleService = req.scope.resolve(SOCIAL_MEDIA_MODULE)
  res.json({ template: await social.retrieveSocialTemplate(req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<PostAdminSocialTemplateUpdate>,
  res: MedusaResponse
) {
  const { result } = await updateSocialTemplateWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id, changed_by: req.auth_context.actor_id },
  })
  res.json({ template: result })
}

export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await deleteSocialTemplateWorkflow(req.scope).run({ input: req.params.id })
  res.json({ id: req.params.id, object: "social_template", deleted: true })
}
