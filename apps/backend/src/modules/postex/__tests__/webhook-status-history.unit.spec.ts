import { appendWebhookStatusHistory } from "../utils/webhook-status-history"

describe("appendWebhookStatusHistory", () => {
  it("appends a new webhook status onto existing track history", () => {
    const existing = JSON.stringify([
      {
        transactionStatusMessage: "At Warehouse",
        transactionStatusMessageCode: "0001",
        updatedAt: "2026-12-07T10:26:36.000+0500",
      },
      {
        transactionStatusMessage: "At Warehouse",
        transactionStatusMessageCode: "0036",
        updatedAt: "2026-12-07T10:28:40.000+0500",
      },
    ])

    const next = appendWebhookStatusHistory(existing, {
      status: "Picked By PostEx",
      statusCode: null,
      statusUpdateDatetime: "2026-12-07 23:48:09.0",
    })

    const parsed = JSON.parse(next || "[]")
    expect(parsed).toHaveLength(3)
    expect(parsed[2]).toEqual({
      transactionStatusMessage: "Picked By PostEx",
      updatedAt: "2026-12-07 23:48:09.0",
    })
  })

  it("skips duplicate consecutive status rows", () => {
    const existing = JSON.stringify([
      {
        transactionStatusMessage: "Booked",
        updatedAt: "2026-12-07T10:00:00.000Z",
      },
    ])

    const next = appendWebhookStatusHistory(existing, {
      status: "Booked",
      statusCode: null,
      statusUpdateDatetime: "2026-12-07 11:00:00.0",
    })

    expect(JSON.parse(next || "[]")).toHaveLength(1)
  })

  it("prefers full statusHistory from payload when present", () => {
    const next = appendWebhookStatusHistory(null, {
      status: "Delivered",
      statusCode: "0005",
      statusUpdateDatetime: null,
      statusHistory: [
        {
          transactionStatusMessage: "Booked",
          transactionStatusMessageCode: "0001",
        },
        {
          transactionStatusMessage: "Delivered",
          transactionStatusMessageCode: "0005",
        },
      ],
    })

    expect(JSON.parse(next || "[]")).toHaveLength(2)
  })
})
