"use server"

import { sdk } from "@lib/config"
import { storeCountry } from "@lib/store-config"
import { HttpTypes } from "@medusajs/types"

const REGION_TTL = 3600

/** Last good region list: survives backend restarts and short outages. */
const KEY = "__storeLastRegions__"
const lastKnown = () =>
  (globalThis as Record<string, unknown>)[KEY] as HttpTypes.StoreRegion[] | undefined

export const listRegions = async (): Promise<HttpTypes.StoreRegion[]> => {
  try {
    const regions = await sdk.client
      .fetch<{ regions: HttpTypes.StoreRegion[] }>(`/store/regions`, {
        method: "GET",
        next: { tags: ["regions"], revalidate: REGION_TTL },
      })
      .then(({ regions }) => regions)
    if (regions?.length) {
      ;(globalThis as Record<string, unknown>)[KEY] = regions
    }
    return regions
  } catch (error) {
    const fallback = lastKnown()
    if (fallback?.length) return fallback
    throw error
  }
}

export const retrieveRegion = async (id: string) => {
  try {
    return await sdk.client
      .fetch<{ region: HttpTypes.StoreRegion }>(`/store/regions/${id}`, {
        method: "GET",
        next: { tags: ["regions"], revalidate: REGION_TTL },
      })
      .then(({ region }) => region)
  } catch (error) {
    const fallback = lastKnown()?.find((region) => region.id === id)
    if (fallback) return fallback
    throw error
  }
}

/**
 * Region for a country code. Throws only when the backend is unreachable and no
 * region was ever loaded; returns undefined when the country is genuinely not sold.
 */
export const getRegion = async (countryCode: string) => {
  const regions = await listRegions()
  const code = (countryCode || storeCountry()).toLowerCase()
  return regions?.find((region) =>
    region.countries?.some((country) => (country?.iso_2 ?? "").toLowerCase() === code)
  )
}
