import { isPostexCanceledStatus } from "../utils/canceled-status"

describe("isPostexCanceledStatus", () => {
  it("treats 0002 and Un-Assigned By Me as canceled", () => {
    expect(
      isPostexCanceledStatus({
        status: "Un-Assigned By Me",
        status_code: "0002",
      })
    ).toBe(true)
  })

  it("reads canceled codes from journey history", () => {
    expect(
      isPostexCanceledStatus({
        status: "Un-Assigned By Me",
        status_code: "0002",
        status_history: JSON.stringify([
          {
            transactionStatusMessage: "At MERCHANT Warehouse",
            transactionStatusMessageCode: "0001",
          },
          {
            transactionStatusMessage: "Booking Cancelled by Merchant",
            transactionStatusMessageCode: "0002",
          },
        ]),
      })
    ).toBe(true)
  })

  it("leaves active bookings alone", () => {
    expect(
      isPostexCanceledStatus({
        status: "At PostEx Warehouse",
        status_code: "0003",
      })
    ).toBe(false)
  })
})
