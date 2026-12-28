import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  findDeliveredOrderWithProduct,
  reviewAuthorName,
  type EligibilityOrder,
} from "../../lib/review-eligibility"
import { PRODUCT_REVIEW_MODULE } from "../../modules/product-review"
import type ProductReviewModuleService from "../../modules/product-review/service"

export type CreateProductReviewInput = {
  customer_id: string
  product_id: string
  rating: number
  title?: string | null
  content: string
  locale?: string | null
}

export type ReviewEligibilityStatus =
  | "eligible"
  | "not_purchased"
  | "already_reviewed"

type ContainerLike = { resolve: (key: string) => unknown }

const ORDER_FIELDS = [
  "id",
  "canceled_at",
  "metadata",
  "items.product_id",
  "fulfillments.delivered_at",
]

/**
 * Orders placed by this customer account.
 *
 * Orders are matched by `customer_id` only. Matching guest orders by email
 * would let anyone register an unverified account with someone else's email
 * (or a `<phone>@guest…` checkout address) and learn which products that
 * person bought. Guest buyers attach an order to their account through the
 * emailed order-transfer flow, which proves they own the address.
 */
export async function loadCustomerOrders(
  container: ContainerLike,
  customerId: string
): Promise<{ orders: EligibilityOrder[]; customer: Record<string, string | null> }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as {
    graph: (input: Record<string, unknown>) => Promise<{ data: unknown[] }>
  }
  const { data: customers } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "first_name", "last_name"],
    filters: { id: customerId },
  })
  const customer = customers[0] as Record<string, string | null> | undefined
  if (!customer) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Customer not found")
  }
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ORDER_FIELDS,
    filters: { customer_id: customerId },
  })
  return { orders: orders as EligibilityOrder[], customer }
}

export async function getReviewEligibility(
  container: ContainerLike,
  customerId: string,
  productId: string
): Promise<{
  status: ReviewEligibilityStatus
  order_id?: string
  customer?: Record<string, string | null>
}> {
  const reviews = container.resolve(PRODUCT_REVIEW_MODULE) as ProductReviewModuleService
  const [existing] = await reviews.listProductReviews(
    { customer_id: customerId, product_id: productId },
    { take: 1 }
  )
  if (existing) {
    return { status: "already_reviewed" }
  }
  const { orders, customer } = await loadCustomerOrders(container, customerId)
  const order = findDeliveredOrderWithProduct(orders, productId)
  return order
    ? { status: "eligible", order_id: order.id, customer }
    : { status: "not_purchased", customer }
}

const checkEligibilityStep = createStep(
  "check-product-review-eligibility",
  async (input: CreateProductReviewInput, { container }) => {
    const eligibility = await getReviewEligibility(
      container,
      input.customer_id,
      input.product_id
    )
    if (eligibility.status === "already_reviewed") {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        "You have already reviewed this product"
      )
    }
    if (eligibility.status !== "eligible") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Only customers who received this product can review it"
      )
    }
    return new StepResponse({
      order_id: eligibility.order_id ?? null,
      author_name: reviewAuthorName(eligibility.customer ?? {}),
    })
  }
)

const createReviewStep = createStep(
  "create-product-review",
  async (
    input: CreateProductReviewInput & { order_id: string | null; author_name: string },
    { container }
  ) => {
    const reviews: ProductReviewModuleService = container.resolve(PRODUCT_REVIEW_MODULE)
    const review = await reviews.createProductReviews({
      product_id: input.product_id,
      customer_id: input.customer_id,
      order_id: input.order_id,
      rating: input.rating,
      title: input.title?.trim() || null,
      content: input.content.trim(),
      author_name: input.author_name,
      locale: input.locale ?? null,
      status: "pending",
    })
    return new StepResponse(review, review.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const reviews: ProductReviewModuleService = container.resolve(PRODUCT_REVIEW_MODULE)
    await reviews.deleteProductReviews(id)
  }
)

export const createProductReviewWorkflow = createWorkflow(
  "create-product-review",
  (input: CreateProductReviewInput) => {
    const checked = checkEligibilityStep(input)
    const createInput = transform({ input, checked }, ({ input, checked }) => ({
      ...input,
      order_id: checked.order_id,
      author_name: checked.author_name,
    }))
    const review = createReviewStep(createInput)
    return new WorkflowResponse(review)
  }
)
