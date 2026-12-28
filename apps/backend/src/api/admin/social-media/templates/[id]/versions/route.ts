import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SOCIAL_MEDIA_MODULE } from "../../../../../../modules/social-media"
import type SocialMediaModuleService from "../../../../../../modules/social-media/service"

/** Earlier versions of a template, newest first, with who replaced each and when. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const social: SocialMediaModuleService = req.scope.resolve(SOCIAL_MEDIA_MODULE)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const versions = await social.listSocialTemplateVersions(
    { template_id: req.params.id },
    { take: 100, order: { created_at: "DESC" } }
  )
  const ids = [...new Set(versions.flatMap(({ replaced_by }) => (replaced_by ? [replaced_by] : [])))]
  const { data: users } = ids.length
    ? await query.graph({ entity: "user", fields: ["id", "email"], filters: { id: ids } })
    : { data: [] }
  const emails = new Map(users.map((user) => [user.id, user.email]))
  res.json({
    versions: versions.map(({ id, content, created_at, replaced_by }) => ({
      id,
      content,
      replaced_at: created_at,
      replaced_by: (replaced_by && emails.get(replaced_by)) || null,
    })),
  })
}
