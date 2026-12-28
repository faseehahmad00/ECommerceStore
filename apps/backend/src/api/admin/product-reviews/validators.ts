import { z } from "@medusajs/framework/zod"

export const PostAdminProductReviewSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
})

export type PostAdminProductReview = z.infer<typeof PostAdminProductReviewSchema>
