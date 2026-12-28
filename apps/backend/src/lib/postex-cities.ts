import type { MedusaContainer } from "@medusajs/framework/types"
import { POSTEX_MODULE } from "../modules/postex"
import type PostexModuleService from "../modules/postex/service"

const TTL_MS = 12 * 60 * 60 * 1000
let cache: { cities: string[]; expiresAt: number } | undefined

/** True once the PostEx courier (Pakistan only) has been set up in the admin. */
export async function isPostexEnabled(container: MedusaContainer): Promise<boolean> {
  try {
    const postex: PostexModuleService = container.resolve(POSTEX_MODULE)
    return Boolean(await postex.getSettings())
  } catch {
    return false
  }
}

/** Cities PostEx delivers to. Empty without PostEx, or while it can't be reached. */
export async function postexCities(container: MedusaContainer): Promise<string[]> {
  if (!(await isPostexEnabled(container))) {
    return []
  }
  if (cache && cache.expiresAt > Date.now()) {
    return cache.cities
  }
  try {
    const postex: PostexModuleService = container.resolve(POSTEX_MODULE)
    const cities = await postex.listDeliveryCities()
    if (cities.length) {
      cache = { cities, expiresAt: Date.now() + TTL_MS }
    }
    return cities
  } catch {
    return cache?.cities ?? []
  }
}

export function matchPostexCity(
  city: string | null | undefined,
  cities: string[]
): string | null {
  const raw = city?.trim()
  if (!raw) {
    return null
  }
  const needle = raw.toLowerCase()
  return cities.find((item) => item.toLowerCase() === needle) || null
}
