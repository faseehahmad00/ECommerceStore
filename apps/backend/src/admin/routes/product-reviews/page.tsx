import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Star } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"

type ReviewStatus = "pending" | "approved" | "rejected"

type Review = {
  id: string
  product_id: string
  product_title: string | null
  product_handle: string | null
  rating: number
  title: string | null
  content: string
  author_name: string
  order_id: string | null
  status: ReviewStatus
  created_at: string
}

const TABS: { status: ReviewStatus; label: string }[] = [
  { status: "pending", label: "Waiting for approval" },
  { status: "approved", label: "Approved" },
  { status: "rejected", label: "Rejected" },
]

const stars = (rating: number) => "★".repeat(rating) + "☆".repeat(5 - rating)

const ProductReviewsPage = () => {
  const [status, setStatus] = useState<ReviewStatus>("pending")
  const [reviews, setReviews] = useState<Review[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch(`/admin/product-reviews?status=${status}&limit=100`, {
        credentials: "include",
      })
      if (!response.ok) {
        throw new Error("Could not load reviews")
      }
      const body = (await response.json()) as { reviews: Review[]; count: number }
      setReviews(body.reviews)
      setCount(body.count)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load reviews")
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    void load()
  }, [load])

  const moderate = async (id: string, next: ReviewStatus) => {
    setBusyId(id)
    try {
      const response = await fetch(`/admin/product-reviews/${id}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      })
      if (!response.ok) {
        throw new Error("Could not update the review")
      }
      toast.success(next === "approved" ? "Review published" : next === "rejected" ? "Review rejected" : "Review moved back")
      setReviews((current) => current.filter((review) => review.id !== id))
      setCount((current) => Math.max(0, current - 1))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the review")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Container className="p-0">
      <div className="flex flex-col gap-2 border-b border-ui-border-base px-6 py-4">
        <Heading level="h1">Product reviews</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Only customers with a delivered order can write a review. Approved
          reviews appear on the product page and as star ratings in search
          results.
        </Text>
        <div className="mt-2 flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <Button
              key={tab.status}
              size="small"
              variant={tab.status === status ? "primary" : "secondary"}
              onClick={() => setStatus(tab.status)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-col divide-y divide-ui-border-base">
        {loading ? (
          <Text size="small" className="px-6 py-5 text-ui-fg-subtle">
            Loading…
          </Text>
        ) : reviews.length === 0 ? (
          <Text size="small" className="px-6 py-5 text-ui-fg-subtle">
            No reviews here.
          </Text>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="flex flex-col gap-2 px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Text weight="plus" className="text-ui-tag-orange-text">
                  {stars(review.rating)}
                </Text>
                <Text weight="plus">{review.title || "(no title)"}</Text>
                <Badge size="2xsmall">{review.author_name}</Badge>
              </div>
              <Text size="small" className="whitespace-pre-line">
                {review.content}
              </Text>
              <Text size="xsmall" className="text-ui-fg-muted">
                {review.product_title ?? review.product_id}
                {review.order_id ? ` · order ${review.order_id}` : ""} ·{" "}
                {new Date(review.created_at).toLocaleString()}
              </Text>
              <div className="flex flex-wrap gap-2">
                {review.status !== "approved" ? (
                  <Button size="small" isLoading={busyId === review.id} onClick={() => void moderate(review.id, "approved")}>
                    Approve
                  </Button>
                ) : null}
                {review.status !== "rejected" ? (
                  <Button size="small" variant="danger" disabled={busyId === review.id} onClick={() => void moderate(review.id, "rejected")}>
                    Reject
                  </Button>
                ) : null}
                {review.status !== "pending" ? (
                  <Button size="small" variant="secondary" disabled={busyId === review.id} onClick={() => void moderate(review.id, "pending")}>
                    Move back to pending
                  </Button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
      {count > reviews.length ? (
        <Text size="small" className="px-6 py-3 text-ui-fg-subtle">
          Showing {reviews.length} of {count}.
        </Text>
      ) : null}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Product reviews",
  icon: Star,
})

export default ProductReviewsPage
