"use server"

import { sdk } from "@lib/config"
import { getAuthHeaders } from "./cookies"

export type ProductReview = {
  id: string
  product_id: string
  rating: number
  title: string | null
  content: string
  author_name: string
  verified: boolean
  created_at: string
}

export type ProductReviewSummary = {
  reviews: ProductReview[]
  count: number
  average: number | null
}

const EMPTY: ProductReviewSummary = { reviews: [], count: 0, average: null }

/** Approved reviews for a product. Never throws: reviews are optional page content. */
export async function listProductReviews(
  productId: string,
  limit = 10
): Promise<ProductReviewSummary> {
  try {
    const res = await sdk.client.fetch<{
      reviews: ProductReview[]
      count: number
      average_rating: number | null
    }>(`/store/product-reviews`, {
      method: "GET",
      query: { product_id: productId, limit, offset: 0 },
      next: { tags: ["reviews", `reviews-${productId}`], revalidate: 900 },
    })
    return {
      reviews: res.reviews ?? [],
      count: res.count ?? 0,
      average: res.average_rating ?? null,
    }
  } catch {
    return EMPTY
  }
}

export type ReviewEligibility =
  | { status: "signed_out" }
  | { status: "eligible" }
  | { status: "not_purchased" }
  | { status: "already_reviewed" }

export async function getReviewEligibility(
  productId: string
): Promise<ReviewEligibility> {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) {
    return { status: "signed_out" }
  }
  try {
    const res = await sdk.client.fetch<{ status: ReviewEligibility["status"] }>(
      `/store/product-reviews/eligibility`,
      { method: "GET", query: { product_id: productId }, headers }
    )
    return { status: res.status } as ReviewEligibility
  } catch (error) {
    // An expired or revoked session should ask the shopper to sign in again,
    // not tell them they never bought the product.
    if ((error as { status?: number })?.status === 401) {
      return { status: "signed_out" }
    }
    return { status: "not_purchased" }
  }
}

export async function submitProductReview(input: {
  product_id: string
  rating: number
  title?: string
  content: string
  locale?: "en" | "ur"
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) {
    return { ok: false, error: "signed_out" }
  }
  const rating = Math.round(Number(input.rating))
  const content = String(input.content ?? "").trim()
  if (!(rating >= 1 && rating <= 5) || content.length < 10 || content.length > 2000) {
    return { ok: false, error: "invalid" }
  }
  try {
    await sdk.client.fetch(`/store/product-reviews`, {
      method: "POST",
      headers,
      body: {
        product_id: input.product_id,
        rating,
        title: input.title?.trim().slice(0, 120) || undefined,
        content,
        locale: input.locale === "ur" ? "ur" : "en",
      },
    })
    return { ok: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : "error"
    return { ok: false, error: message }
  }
}
