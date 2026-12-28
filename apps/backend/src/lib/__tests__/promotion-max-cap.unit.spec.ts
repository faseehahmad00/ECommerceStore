import {
  clampPromotionActions,
  mergeMaxDiscountIntoMetadata,
  normalizeMaxDiscountAmountInput,
  parseMaxDiscountAmount,
  PROMOTION_MAX_DISCOUNT_METADATA_KEY,
} from "../promotion-max-cap"

describe("promotion max cap", () => {
  it("parses and normalizes max discount amounts", () => {
    expect(parseMaxDiscountAmount({ max_discount_amount: 500 })).toBe(500)
    expect(parseMaxDiscountAmount({ max_discount_amount: "250.5" })).toBe(250.5)
    expect(parseMaxDiscountAmount({ max_discount_amount: 0 })).toBeNull()
    expect(normalizeMaxDiscountAmountInput("")).toBeNull()
    expect(normalizeMaxDiscountAmountInput(undefined)).toBeUndefined()
    expect(normalizeMaxDiscountAmountInput("500.456")).toBe(500.46)
  })

  it("clamps percentage adjustments proportionally to the max cap", () => {
    const actions = clampPromotionActions(
      [
        {
          action: "addItemAdjustment",
          code: "SAVE10",
          item_id: "item_1",
          amount: 400,
        },
        {
          action: "addItemAdjustment",
          code: "SAVE10",
          item_id: "item_2",
          amount: 400,
        },
        {
          action: "addItemAdjustment",
          code: "OTHER",
          item_id: "item_3",
          amount: 100,
        },
      ],
      [
        {
          code: "SAVE10",
          isPercentage: true,
          maxDiscountAmount: 500,
        },
        {
          code: "OTHER",
          isPercentage: true,
          maxDiscountAmount: null,
        },
      ]
    )

    expect(actions[0].amount).toBe(250)
    expect(actions[1].amount).toBe(250)
    expect(actions[2].amount).toBe(100)
    expect(Number(actions[0].amount) + Number(actions[1].amount)).toBe(500)
  })

  it("does not clamp when under the cap or for fixed promotions", () => {
    const actions = clampPromotionActions(
      [
        {
          action: "addItemAdjustment",
          code: "SAVE10",
          item_id: "item_1",
          amount: 100,
        },
      ],
      [
        {
          code: "SAVE10",
          isPercentage: false,
          maxDiscountAmount: 50,
        },
      ]
    )
    expect(actions[0].amount).toBe(100)
  })

  it("merges metadata max cap values", () => {
    expect(
      mergeMaxDiscountIntoMetadata({ source: "x" }, 500)
    ).toEqual({
      source: "x",
      [PROMOTION_MAX_DISCOUNT_METADATA_KEY]: 500,
    })
    expect(
      mergeMaxDiscountIntoMetadata(
        { [PROMOTION_MAX_DISCOUNT_METADATA_KEY]: 500 },
        null
      )
    ).toEqual({})
  })
})
