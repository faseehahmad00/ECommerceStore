import {
  canonicalizePostexTrackingUrl,
  postexTrackingUrl,
} from "../utils/tracking-url"

describe("postexTrackingUrl", () => {
  it("uses /tracking?cn=", () => {
    expect(postexTrackingUrl("26785340000006")).toBe(
      "https://postex.pk/tracking?cn=26785340000006"
    )
  })

  it("rewrites the old /track/?cn= path", () => {
    expect(
      canonicalizePostexTrackingUrl(
        "26785340000006",
        "https://postex.pk/track/?cn=26785340000006"
      )
    ).toBe("https://postex.pk/tracking?cn=26785340000006")
  })
})
