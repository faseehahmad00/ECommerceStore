import {
  averageRating,
  findDeliveredOrderWithProduct,
  isOrderDelivered,
  reviewAuthorName,
} from "../review-eligibility"

describe("review eligibility", () => {
  it("treats a PostEx delivered status as delivered", () => {
    expect(
      isOrderDelivered({ id: "o1", metadata: { postex: { status: "Delivered" } } })
    ).toBe(true)
  })

  it("treats a delivered fulfillment as delivered", () => {
    expect(
      isOrderDelivered({ id: "o1", fulfillments: [{ delivered_at: "2026-12-01" }] })
    ).toBe(true)
  })

  it("never counts a canceled order", () => {
    expect(
      isOrderDelivered({
        id: "o1",
        canceled_at: "2026-12-02",
        metadata: { postex: { status: "Delivered" } },
      })
    ).toBe(false)
  })

  it("finds only delivered orders that contain the product", () => {
    const orders = [
      { id: "pending", items: [{ product_id: "p1" }] },
      {
        id: "other",
        metadata: { postex: { status_code: "0005" } },
        items: [{ product_id: "p2" }],
      },
      {
        id: "match",
        metadata: { postex: { status: "Delivered" } },
        items: [{ product_id: "p1" }],
      },
    ]
    expect(findDeliveredOrderWithProduct(orders, "p1")?.id).toBe("match")
    expect(findDeliveredOrderWithProduct(orders, "p3")).toBeUndefined()
  })

  it("shows first name and last initial only", () => {
    expect(reviewAuthorName({ first_name: "Ayesha", last_name: "khan" })).toBe("Ayesha K.")
    expect(reviewAuthorName({ first_name: "", last_name: "Khan" })).toBe("Verified customer")
  })

  it("rounds the average to one decimal", () => {
    expect(averageRating([5, 4, 4])).toBe(4.3)
    expect(averageRating([])).toBeNull()
  })
})
