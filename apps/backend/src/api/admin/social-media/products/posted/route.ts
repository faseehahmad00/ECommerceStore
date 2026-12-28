import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { SOCIAL_MEDIA_MODULE } from "../../../../../modules/social-media"
import type SocialMediaModuleService from "../../../../../modules/social-media/service"
import { updateSocialProductsWorkflow } from "../../../../../workflows/social-media/update-social-products"
import type { PostAdminProductsPosted } from "../../validators"

/** Marks products as posted on social media, or takes the mark off. */
export async function POST(
  req: AuthenticatedMedusaRequest<PostAdminProductsPosted>,
  res: MedusaResponse
) {
  const { posted } = req.validatedBody
  const ids = [...new Set(req.validatedBody.product_ids)]
  const social: SocialMediaModuleService = req.scope.resolve(SOCIAL_MEDIA_MODULE)
  const rows = await social.listSocialProducts(
    { product_id: ids, posted_at: { $ne: null } },
    { select: ["product_id"], take: ids.length }
  )
  // A product that is already posted keeps its first date.
  const marked = new Set(rows.map((row) => row.product_id))
  const change = ids.filter((id) => marked.has(id) !== posted)
  if (change.length) {
    await updateSocialProductsWorkflow(req.scope).run({
      input: {
        products: change.map((product_id) => ({
          product_id,
          posted_at: posted ? new Date() : null,
        })),
      },
    })
  }
  res.json({ changed: change.length })
}
