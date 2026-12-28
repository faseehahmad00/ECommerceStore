import { z } from "@medusajs/framework/zod"
import { REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH } from "../../../lib/review-eligibility"

export const PostStoreProductReviewSchema = z.object({
  product_id: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional().nullable(),
  content: z.string().trim().min(REVIEW_MIN_LENGTH).max(REVIEW_MAX_LENGTH),
  locale: z.enum(["en", "ur"]).optional(),
})

export type PostStoreProductReview = z.infer<typeof PostStoreProductReviewSchema>
