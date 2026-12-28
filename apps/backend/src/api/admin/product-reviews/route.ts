import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { PRODUCT_REVIEW_MODULE } from "../../../modules/product-review"
import type ProductReviewModuleService from "../../../modules/product-review/service"

const STATUSES = new Set(["pending", "approved", "rejected"])

/** Reviews for moderation, with the product title for context. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const status = typeof req.query.status === "string" && STATUSES.has(req.query.status)
    ? (req.query.status as "pending" | "approved" | "rejected")
    : "pending"
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100)
  const offset = Math.max(Number(req.query.offset) || 0, 0)

  const reviews: ProductReviewModuleService = req.scope.resolve(PRODUCT_REVIEW_MODULE)
  const [rows, count] = await reviews.listAndCountProductReviews(
    { status },
    { take: limit, skip: offset, order: { created_at: "DESC" } }
  )

  const productIds = [...new Set(rows.map((r) => r.product_id))]
  const titles = new Map<string, { title: string; handle: string }>()
  if (productIds.length) {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "title", "handle"],
      filters: { id: productIds },
    })
    for (const product of products) {
      titles.set(product.id, { title: product.title, handle: product.handle })
    }
  }

  res.json({
    reviews: rows.map((review) => ({
      ...review,
      product_title: titles.get(review.product_id)?.title ?? null,
      product_handle: titles.get(review.product_id)?.handle ?? null,
    })),
    count,
    limit,
    offset,
  })
}
