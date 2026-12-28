import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { updateProductReviewStatusWorkflow } from "../../../../workflows/product-review/update-product-review-status"
import type { PostAdminProductReview } from "../validators"

/** Approve, reject, or move a review back to pending. */
export async function POST(
  req: AuthenticatedMedusaRequest<PostAdminProductReview>,
  res: MedusaResponse
) {
  const { result } = await updateProductReviewStatusWorkflow(req.scope).run({
    input: { id: req.params.id, status: req.validatedBody.status },
  })
  res.json({ review: result })
}
