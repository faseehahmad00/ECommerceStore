import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { updateSocialProductsWorkflow } from "../../../../../../workflows/social-media/update-social-products"
import type { PostAdminSocialWords } from "../../../validators"

/** Keeps the corrected words for a product's images, or clears them with null. */
export async function POST(
  req: AuthenticatedMedusaRequest<PostAdminSocialWords>,
  res: MedusaResponse
) {
  const { words } = req.validatedBody
  await updateSocialProductsWorkflow(req.scope).run({
    input: { products: [{ product_id: req.params.id, words }] },
  })
  res.json({ words })
}
