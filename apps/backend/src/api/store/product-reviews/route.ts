import type {
  AuthenticatedMedusaRequest,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { averageRating } from "../../../lib/review-eligibility"
import { PRODUCT_REVIEW_MODULE } from "../../../modules/product-review"
import type ProductReviewModuleService from "../../../modules/product-review/service"
import { createProductReviewWorkflow } from "../../../workflows/product-review/create-product-review"
import type { PostStoreProductReview } from "./validators"

const first = (value: unknown) =>
  typeof value === "string" ? value : Array.isArray(value) ? String(value[0] ?? "") : ""

/** Approved reviews for one product, newest first, with count and average. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const productId = first(req.query.product_id).trim()
  if (!productId) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "product_id is required")
  }
  const limit = Math.min(Math.max(Number(first(req.query.limit)) || 10, 1), 50)
  const offset = Math.max(Number(first(req.query.offset)) || 0, 0)

  const reviews: ProductReviewModuleService = req.scope.resolve(PRODUCT_REVIEW_MODULE)
  const filters = { product_id: productId, status: "approved" as const }
  const [page, count] = await reviews.listAndCountProductReviews(filters, {
    take: limit,
    skip: offset,
    order: { created_at: "DESC" },
    select: ["id", "product_id", "rating", "title", "content", "author_name", "created_at"],
  })
  // Ratings only, so the average covers every approved review, not just this page.
  const all = await reviews.listProductReviews(filters, { select: ["rating"] })

  res.set("Cache-Control", "public, max-age=60")
  res.json({
    reviews: page.map((review) => ({ ...review, verified: true })),
    count,
    average_rating: averageRating(all.map((review) => review.rating)),
    limit,
    offset,
  })
}

/** A signed-in customer reviews a product from a delivered order. Starts as pending. */
export async function POST(
  req: AuthenticatedMedusaRequest<PostStoreProductReview>,
  res: MedusaResponse
) {
  const body = req.validatedBody
  const { result } = await createProductReviewWorkflow(req.scope).run({
    input: {
      customer_id: req.auth_context.actor_id,
      product_id: body.product_id,
      rating: body.rating,
      title: body.title ?? null,
      content: body.content,
      locale: body.locale ?? null,
    },
  })
  res.status(201).json({
    review: { id: result.id, status: result.status },
  })
}
