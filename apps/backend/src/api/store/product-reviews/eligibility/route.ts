import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { getReviewEligibility } from "../../../../workflows/product-review/create-product-review"

/** Whether the signed-in customer may review a product (delivered order, no review yet). */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const productId = typeof req.query.product_id === "string" ? req.query.product_id.trim() : ""
  if (!productId) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "product_id is required")
  }
  const { status } = await getReviewEligibility(req.scope, req.auth_context.actor_id, productId)
  res.set("Cache-Control", "private, no-store")
  res.json({ status })
}
