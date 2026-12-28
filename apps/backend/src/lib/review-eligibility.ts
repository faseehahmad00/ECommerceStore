import { isPostexDeliveredStatus } from "../modules/postex/utils/delivered-status"

export const REVIEW_MIN_LENGTH = 10
export const REVIEW_MAX_LENGTH = 2000

export type EligibilityOrder = {
  id: string
  canceled_at?: string | Date | null
  metadata?: Record<string, unknown> | null
  items?: ({ product_id?: string | null } | null)[] | null
  fulfillments?: ({ delivered_at?: string | Date | null } | null)[] | null
}

/** An order counts as delivered when PostEx says so or a fulfillment was marked delivered. */
export function isOrderDelivered(order: EligibilityOrder): boolean {
  if (order.canceled_at) {
    return false
  }
  const postex = order.metadata?.postex as
    | { status?: string | null; status_code?: string | null }
    | undefined
  if (postex && isPostexDeliveredStatus(postex)) {
    return true
  }
  return Boolean(order.fulfillments?.some((f) => f?.delivered_at))
}

/** The first delivered order that contains the product, if any. */
export function findDeliveredOrderWithProduct(
  orders: EligibilityOrder[],
  productId: string
): EligibilityOrder | undefined {
  return orders.find(
    (order) =>
      isOrderDelivered(order) &&
      Boolean(order.items?.some((item) => item?.product_id === productId))
  )
}

/** "Ayesha K." style display name; never the full surname or email. */
export function reviewAuthorName(customer: {
  first_name?: string | null
  last_name?: string | null
}): string {
  const first = customer.first_name?.trim()
  const lastInitial = customer.last_name?.trim().charAt(0)
  if (!first) {
    return "Verified customer"
  }
  return lastInitial ? `${first} ${lastInitial.toUpperCase()}.` : first
}

export function averageRating(ratings: number[]): number | null {
  if (!ratings.length) {
    return null
  }
  const sum = ratings.reduce((total, rating) => total + rating, 0)
  return Math.round((sum / ratings.length) * 10) / 10
}
