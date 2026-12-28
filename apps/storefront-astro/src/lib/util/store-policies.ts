import { HttpTypes } from "@medusajs/types"

export type StorePolicies = {
  returnWindowDays: number
  freeReturns: boolean
  shippingRate: number
  handlingDays: { min: number; max: number }
  transitDays: { min: number; max: number }
}

const toNumber = (value: unknown) => {
  const number =
    typeof value === "string" && value.trim() === "" ? NaN : Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

/**
 * Delivery and return promises for search engines and product Markdown. They
 * come from the region's metadata in Medusa Admin (return_window_days,
 * shipping_rate, handling_days_min/max, transit_days_min/max, free_returns).
 * Null until all of them are set, so the shop never promises something its
 * owner did not write down.
 */
export const getRegionPolicies = (
  region: Pick<HttpTypes.StoreRegion, "metadata"> | null | undefined
): StorePolicies | null => {
  const metadata = region?.metadata ?? {}
  const read = (key: string) => toNumber(metadata[key] ?? "")
  const returnWindowDays = read("return_window_days")
  const shippingRate = read("shipping_rate")
  const handlingMin = read("handling_days_min")
  const handlingMax = read("handling_days_max")
  const transitMin = read("transit_days_min")
  const transitMax = read("transit_days_max")
  if (
    returnWindowDays === null ||
    shippingRate === null ||
    handlingMin === null ||
    handlingMax === null ||
    transitMin === null ||
    transitMax === null
  ) {
    return null
  }
  return {
    returnWindowDays,
    freeReturns: metadata.free_returns === true || metadata.free_returns === "true",
    shippingRate,
    handlingDays: { min: handlingMin, max: handlingMax },
    transitDays: { min: transitMin, max: transitMax },
  }
}

const businessDays = (range: { min: number; max: number }) => ({
  "@type": "QuantitativeValue",
  minValue: range.min,
  maxValue: range.max,
  unitCode: "DAY",
})

export const buildShippingDetails = (
  policies: StorePolicies,
  countryCode: string,
  currencyCode: string
) => ({
  "@type": "OfferShippingDetails",
  shippingRate: {
    "@type": "MonetaryAmount",
    value: policies.shippingRate,
    currency: currencyCode.toUpperCase(),
  },
  shippingDestination: {
    "@type": "DefinedRegion",
    addressCountry: countryCode.toUpperCase(),
  },
  deliveryTime: {
    "@type": "ShippingDeliveryTime",
    handlingTime: businessDays(policies.handlingDays),
    transitTime: businessDays(policies.transitDays),
  },
})

export const buildReturnPolicy = (
  policies: StorePolicies,
  countryCode: string
) => ({
  "@type": "MerchantReturnPolicy",
  applicableCountry: countryCode.toUpperCase(),
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: policies.returnWindowDays,
  returnMethod: "https://schema.org/ReturnByMail",
  returnFees: policies.freeReturns
    ? "https://schema.org/FreeReturn"
    : "https://schema.org/ReturnFeesCustomerResponsibility",
})

export const buildRegionsReturnPolicies = (regions: HttpTypes.StoreRegion[]) =>
  regions.flatMap((region) => {
    const policies = getRegionPolicies(region)
    if (!policies) {
      return []
    }
    return (region.countries ?? [])
      .filter((country) => country.iso_2)
      .map((country) => buildReturnPolicy(policies, country.iso_2!))
  })

export const formatDayRange = ({ min, max }: { min: number; max: number }) =>
  min === max ? `${min}` : `${min}-${max}`
