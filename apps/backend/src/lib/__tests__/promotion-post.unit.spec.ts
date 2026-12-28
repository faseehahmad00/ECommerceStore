import { describePromotion, storeDay, type PromotionForPost } from "../promotion-post"

beforeAll(() => {
  process.env.STORE_TIMEZONE = "Asia/Karachi"
})

const now = new Date("2026-12-25T12:00:00Z")
const describeIt = (promotion: PromotionForPost, names?: Map<string, { en: string; ur: string }>) =>
  describePromotion({ status: "active", ...promotion }, names, now)
const percent = { type: "percentage", value: 5 }
const campaign = { ends_at: "2027-01-31T19:00:00Z" }

describe("storeDay", () => {
  it("uses the store's time zone", () => {
    expect(storeDay("2027-01-30T20:00:00Z")).toBe("2027-01-31")
  })

  it("counts a midnight end as the day before", () => {
    // 1 February 00:00 in that time zone.
    expect(storeDay("2027-01-31T19:00:00Z", true)).toBe("2027-01-31")
    expect(storeDay("2027-01-31T18:59:00Z", true)).toBe("2027-01-31")
    expect(storeDay("2027-01-31T19:01:00Z", true)).toBe("2027-02-01")
  })
})

describe("describePromotion", () => {
  it("reads the code, offer and end date", () => {
    expect(describeIt({ code: " save5 ", application_method: percent, campaign })).toEqual({
      code: "SAVE5",
      no_code: null,
      offer: "5%",
      end_date: "2027-01-31",
      conditions: { en: [], ur: [] },
      warnings: [],
    })
    expect(
      describeIt({ code: "A", application_method: { type: "fixed", value: 1250 }, campaign }).offer
    ).toBe("$1,250")
  })

  it("says how often it can be used", () => {
    const uses = (extra: PromotionForPost) =>
      describeIt({ code: "A", application_method: percent, campaign, ...extra }).conditions.en
    expect(uses({ limit: 1 })).toEqual(["One-time use only"])
    expect(uses({ limit: 50 })).toEqual(["First 50 orders only"])
    expect(
      uses({ campaign: { ...campaign, budget: { type: "use_by_attribute", limit: 1 } } })
    ).toEqual(["One use per customer"])
    expect(uses({ limit: 20, campaign: { ...campaign, budget: { type: "usage", limit: 20 } } })).toEqual([
      "First 20 orders only",
    ])
  })

  it("says the minimum order and the maximum discount", () => {
    const { conditions } = describeIt({
      code: "A",
      application_method: percent,
      campaign,
      rules: [{ attribute: "subtotal", operator: "gte", values: [{ value: "2000" }] }],
      metadata: { max_discount_amount: 500 },
    })
    expect(conditions.en).toEqual(["Minimum order $2,000", "Max discount $500"])
    expect(conditions.ur).toHaveLength(2)
  })

  it("names the products it is for, or says they are selected", () => {
    const names = new Map([["pcol_1", { en: "Acme", ur: "ایکمی" }]])
    const target = (ids: string[]) =>
      describeIt(
        {
          code: "A",
          campaign,
          application_method: {
            ...percent,
            target_rules: [
              { attribute: "items.product.collection_id", operator: "in", values: ids.map((value) => ({ value })) },
            ],
          },
        },
        names
      ).conditions.en
    expect(target(["pcol_1"])).toEqual(["On Acme only"])
    expect(target(["pcol_1", "unknown"])).toEqual(["On selected products only"])
  })

  it("warns about a condition it can't read instead of hiding it", () => {
    const { warnings } = describeIt({
      code: "A",
      application_method: percent,
      campaign,
      rules: [{ attribute: "customer.groups.id", operator: "in", values: [{ value: "cusgroup_x" }] }],
    })
    expect(warnings).toEqual(["One of its conditions could not be read, so it is not on the image."])
  })

  it("warns when the code doesn't work now", () => {
    const warnings = (extra: PromotionForPost) =>
      describeIt({ code: "A", application_method: percent, campaign, ...extra }).warnings.join(" ")
    expect(warnings({ campaign: { ends_at: "2026-12-01T00:00:00Z" } })).toMatch(/has ended/)
    expect(warnings({ campaign: null })).toMatch(/no end date/)
    expect(warnings({ status: "draft" })).toMatch(/is draft/)
    expect(warnings({ limit: 1, used: 1 })).toMatch(/used up/)
    expect(
      warnings({ campaign: { ...campaign, starts_at: "2027-01-04T19:00:00Z" } })
    ).toMatch(/until 5 January/)
  })
})
