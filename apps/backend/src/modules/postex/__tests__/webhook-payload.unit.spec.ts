import { parsePostexWebhookPayload } from "../utils/webhook-payload"

describe("parsePostexWebhookPayload", () => {
  it("reads flat tracking + status fields", () => {
    const parsed = parsePostexWebhookPayload({
      trackingNumber: "CX-123",
      orderRefNumber: "order_1",
      transactionStatus: "Delivered",
      transactionStatusMessageCode: "0005",
    })
    expect(parsed.trackingNumber).toBe("CX-123")
    expect(parsed.orderRefNumber).toBe("order_1")
    expect(parsed.status).toBe("Delivered")
    expect(parsed.statusCode).toBe("0005")
  })

  it("unwraps dist envelopes and history", () => {
    const parsed = parsePostexWebhookPayload({
      statusCode: "200",
      dist: {
        trackingNumber: "CX-999",
        transactionStatus: "At PostEx Warehouse",
        transactionStatusHistory: [
          {
            transactionStatusMessage: "At Merchant's Warehouse",
            transactionStatusMessageCode: "0001",
          },
          {
            transactionStatusMessage: "At PostEx Warehouse",
            transactionStatusMessageCode: "0003",
          },
        ],
      },
    })
    expect(parsed.trackingNumber).toBe("CX-999")
    expect(parsed.status).toBe("At PostEx Warehouse")
    expect(parsed.statusHistory?.[1]?.transactionStatusMessageCode).toBe(
      "0003"
    )
  })

  it("accepts alternate key names used by third-party docs", () => {
    const parsed = parsePostexWebhookPayload({
      data: {
        tracking_number: "CX-ALT",
        status: "In Transit",
        statusCode: "0004",
        merchantOrderId: "display-42",
      },
    })
    expect(parsed.trackingNumber).toBe("CX-ALT")
    expect(parsed.orderRefNumber).toBe("display-42")
    expect(parsed.status).toBe("In Transit")
    expect(parsed.statusCode).toBe("0004")
  })

  it("parses live PostEx status webhook shape", () => {
    const parsed = parsePostexWebhookPayload({
      trackingNumber: "22785340000011",
      orderReferenceNumber: "39",
      statusUpdateDatetime: "2026-12-07 23:48:09.0",
      orderStatus: "Picked By PostEx",
      returnRequested: false,
      lastAttemptReason: null,
    })
    expect(parsed.trackingNumber).toBe("22785340000011")
    expect(parsed.orderRefNumber).toBe("39")
    expect(parsed.status).toBe("Picked By PostEx")
    expect(parsed.statusUpdateDatetime).toBe("2026-12-07 23:48:09.0")
    expect(parsed.statusCode).toBeNull()
  })
})
