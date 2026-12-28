import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { SOCIAL_MEDIA_MODULE } from "../../../../modules/social-media"
import type SocialMediaModuleService from "../../../../modules/social-media/service"
import { createSocialTemplateWorkflow } from "../../../../workflows/social-media/templates"
import type { PostAdminSocialTemplate } from "../validators"

/** Every template, or one type (`?type=product`), or only those in use (`?active=true`). */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { type, active } = req.query
  const social: SocialMediaModuleService = req.scope.resolve(SOCIAL_MEDIA_MODULE)
  const templates = await social.listSocialTemplates(
    {
      ...(type === "product" || type === "multi" || type === "promo" ? { type } : {}),
      ...(active === "true" ? { is_active: true } : {}),
    },
    { take: 500, order: { rank: "ASC", created_at: "ASC" } }
  )
  res.json({ templates })
}

export async function POST(
  req: AuthenticatedMedusaRequest<PostAdminSocialTemplate>,
  res: MedusaResponse
) {
  const { result } = await createSocialTemplateWorkflow(req.scope).run({
    input: { rank: 1000, ...req.validatedBody },
  })
  res.json({ template: result })
}
