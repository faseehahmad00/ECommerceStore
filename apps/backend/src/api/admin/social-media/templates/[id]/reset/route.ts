import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { SOCIAL_MEDIA_MODULE } from "../../../../../../modules/social-media"
import { BUILTIN_TEMPLATES } from "../../../../../../modules/social-media/builtin"
import type SocialMediaModuleService from "../../../../../../modules/social-media/service"
import { updateSocialTemplateWorkflow } from "../../../../../../workflows/social-media/templates"

/** Puts a design that came with the store back to how it was. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const social: SocialMediaModuleService = req.scope.resolve(SOCIAL_MEDIA_MODULE)
  const { builtin_key } = await social.retrieveSocialTemplate(req.params.id)
  const original = BUILTIN_TEMPLATES.find((template) => template.key === builtin_key)
  if (!original) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "This template was made in the admin, so it has no original to go back to"
    )
  }
  const { name, type, html_en, html_ur, css, caption_en, caption_ur } = original
  const { result } = await updateSocialTemplateWorkflow(req.scope).run({
    input: {
      id: req.params.id,
      changed_by: req.auth_context.actor_id,
      name,
      type,
      html_en,
      html_ur,
      css,
      caption_en,
      caption_ur,
      images: null,
    },
  })
  res.json({ template: result })
}
