import {
  DEFAULT_STOREFRONT_SETTINGS,
  normalizeStorefrontSettings,
  storefrontSettingsProblems,
} from "../config"

describe("storefront settings", () => {
  it("fills in defaults for an empty store", () => {
    expect(normalizeStorefrontSettings(undefined)).toEqual(DEFAULT_STOREFRONT_SETTINGS)
  })

  it("keeps saved values and drops unknown keys", () => {
    const settings = normalizeStorefrontSettings({
      business: { name: "  Corner Shop ", secret: "x" },
      extra: true,
    })
    expect(settings.business.name).toBe("Corner Shop")
    expect(settings.business).not.toHaveProperty("secret")
    expect(settings).not.toHaveProperty("extra")
  })

  it("refuses script links and protocol-relative links", () => {
    const settings = normalizeStorefrontSettings({
      logos: { header: "javascript:alert(1)", icon: "//evil.example/x.png" },
      header: { links: [{ label: "Bad", href: "javascript:alert(1)" }, { label: "Sale", href: "/collections/sale" }] },
      theme: { primary: "red;}body{display:none" },
    })
    expect(settings.logos.header).toBe("")
    expect(settings.logos.icon).toBe("")
    expect(settings.header.links).toEqual([{ label: "Sale", href: "/collections/sale" }])
    expect(settings.theme.primary).toBe(DEFAULT_STOREFRONT_SETTINGS.theme.primary)
  })

  it("explains what is wrong", () => {
    expect(
      storefrontSettingsProblems({
        business: { name: "" },
        checkout: { bank_transfer: true, cash_on_delivery: true },
        social: { x: "not a link" },
      })
    ).toHaveLength(3)
    expect(storefrontSettingsProblems({ business: { name: "Shop" } })).toEqual([])
  })
})
