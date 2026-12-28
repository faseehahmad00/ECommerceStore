import {
  bucketStart,
  eachBucket,
  normalizeSource,
  parseGranularity,
  parseInsightDayRange,
  previousRange,
  sanitizeStorefrontEvents,
  startOfDay,
  stripPrivateParams,
} from "../storefront-insights"

describe("storefront insights", () => {
  it("keeps valid events and drops unknown types", () => {
    const events = sanitizeStorefrontEvents([
      {
        visitor_id: "v12345678",
        session_id: "s12345678",
        type: "product_view",
        path: "/us/products/desk-lamp",
        product_handle: "desk-lamp",
        quantity: 2.8,
      },
      {
        visitor_id: "short",
        session_id: "s12345678",
        type: "page_view",
      },
      {
        visitor_id: "v12345678",
        session_id: "s12345678",
        type: "drop_table",
      },
    ])

    expect(events).toHaveLength(1)
    expect(events[0].type).toBe("product_view")
    expect(events[0].quantity).toBe(2)
    expect(events[0].product_handle).toBe("desk-lamp")
    expect(events[0].source).toBe("direct")
  })

  it("keeps only allowed session context values", () => {
    const [event] = sanitizeStorefrontEvents([
      {
        visitor_id: "v12345678",
        session_id: "s12345678",
        type: "page_view",
        device: "mobile",
        locale: "ur",
        country: "pk",
        source: "l.facebook.com",
        medium: "CPC",
      },
    ])
    expect(event.device).toBe("mobile")
    expect(event.locale).toBe("ur")
    expect(event.country).toBe("PK")
    expect(event.source).toBe("facebook")
    expect(event.medium).toBe("cpc")

    const [bad] = sanitizeStorefrontEvents([
      {
        visitor_id: "v12345678",
        session_id: "s12345678",
        type: "page_view",
        device: "fridge",
        locale: "fr",
        country: "Pakistan",
        source: "<script>",
      },
    ])
    expect(bad.device).toBeNull()
    expect(bad.locale).toBeNull()
    expect(bad.country).toBeNull()
    expect(bad.source).toBe("direct")
  })

  it("groups well-known referrers", () => {
    expect(normalizeSource("www.google.com.pk")).toBe("google")
    expect(normalizeSource("wa.me")).toBe("whatsapp")
    expect(normalizeSource("chatgpt.com")).toBe("chatgpt")
    expect(normalizeSource("newsletter")).toBe("newsletter")
  })

  it("orders a reversed date range and finds the previous period", () => {
    const range = parseInsightDayRange("2026-12-20", "2026-12-01")
    expect(range.from).toBe("2026-12-01")
    expect(range.to).toBe("2026-12-20")
    expect(range.days).toBe(20)
    const prev = previousRange(range)
    expect(prev.to).toBe("2026-11-30")
    expect(prev.from).toBe("2026-11-11")
    expect(range.fromDate.toISOString()).toBe("2026-12-01T00:00:00.000Z")
    expect(range.toDate.toISOString()).toBe("2026-12-20T23:59:59.999Z")
  })

  it("starts days in the store's time zone, daylight saving included", () => {
    expect(startOfDay("2026-12-01", "Asia/Kolkata").toISOString()).toBe("2026-11-30T18:30:00.000Z")
    expect(startOfDay("2026-03-29", "Europe/London").toISOString()).toBe("2026-03-29T00:00:00.000Z")
    expect(startOfDay("2026-03-30", "Europe/London").toISOString()).toBe("2026-03-29T23:00:00.000Z")
    expect(startOfDay("2026-11-02", "America/New_York").toISOString()).toBe("2026-11-02T05:00:00.000Z")
  })

  it("buckets by day, Monday weeks and months", () => {
    expect(bucketStart("2026-12-17", "week")).toBe("2026-12-14")
    expect(bucketStart("2026-12-14", "week")).toBe("2026-12-14")
    expect(bucketStart("2026-12-17", "month")).toBe("2026-12-01")
    expect(eachBucket("2026-11-25", "2026-12-17", "month")).toEqual([
      "2026-11-01",
      "2026-12-01",
    ])
    expect(eachBucket("2026-12-01", "2026-12-03", "day")).toHaveLength(3)
    expect(parseGranularity(undefined, 200)).toBe("week")
    expect(parseGranularity("month", 10)).toBe("month")
  })

  it("drops tokens and emails from recorded paths", () => {
    expect(
      stripPrivateParams("/pk/account/reset-password?token=abc&email=a%40b.com")
    ).toBe("/pk/account/reset-password")
    expect(stripPrivateParams("/pk/store?q=arnica&token=x&page=2")).toBe(
      "/pk/store?q=arnica&page=2"
    )
    expect(stripPrivateParams("/pk/store")).toBe("/pk/store")
  })
})
