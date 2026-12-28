import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { revalidateStorefront } from "../../lib/storefront-revalidate"
import { PRODUCT_REVIEW_MODULE } from "../../modules/product-review"
import type ProductReviewModuleService from "../../modules/product-review/service"

export type UpdateProductReviewStatusInput = {
  id: string
  status: "pending" | "approved" | "rejected"
}

const updateStatusStep = createStep(
  "update-product-review-status",
  async (input: UpdateProductReviewStatusInput, { container }) => {
    const reviews: ProductReviewModuleService = container.resolve(PRODUCT_REVIEW_MODULE)
    const before = await reviews.retrieveProductReview(input.id)
    const updated = await reviews.updateProductReviews({
      id: input.id,
      status: input.status,
    })
    return new StepResponse(updated, { id: before.id, status: before.status })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const reviews: ProductReviewModuleService = container.resolve(PRODUCT_REVIEW_MODULE)
    await reviews.updateProductReviews(previous)
  }
)

/** Approved or withdrawn reviews change the product page and its star markup. */
const refreshProductPageStep = createStep(
  "refresh-reviewed-product-page",
  async (input: { product_id: string }, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    await revalidateStorefront(logger, "product review moderated", {
      tags: [`reviews-${input.product_id}`],
      product_ids: [input.product_id],
    })
    return new StepResponse(undefined)
  }
)

export const updateProductReviewStatusWorkflow = createWorkflow(
  "update-product-review-status",
  (input: UpdateProductReviewStatusInput) => {
    const review = updateStatusStep(input)
    refreshProductPageStep({ product_id: review.product_id })
    return new WorkflowResponse(review)
  }
)
