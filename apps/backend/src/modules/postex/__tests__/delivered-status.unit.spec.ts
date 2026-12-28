import { isPostexDeliveredStatus } from "../utils/delivered-status"

describe("isPostexDeliveredStatus", () => {
  it("matches Delivered labels and 0005 codes", () => {
    expect(isPostexDeliveredStatus({ status: "Delivered" })).toBe(true)
    expect(isPostexDeliveredStatus({ status: "Parcel Delivered" })).toBe(true)
    expect(
      isPostexDeliveredStatus({ status: "In Transit", status_code: "0005" })
    ).toBe(true)
  })

  it("ignores non-delivered statuses", () => {
    expect(isPostexDeliveredStatus({ status: "Picked By PostEx" })).toBe(false)
    expect(isPostexDeliveredStatus({ status: "Booked", status_code: "0036" })).toBe(
      false
    )
    expect(isPostexDeliveredStatus({ status: null, status_code: null })).toBe(
      false
    )
  })
})
