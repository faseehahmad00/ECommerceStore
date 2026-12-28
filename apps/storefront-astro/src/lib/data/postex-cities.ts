"use server"

import { sdk } from "@lib/config"

/**
 * Cities the courier delivers to, when the PostEx plugin is set up. Empty for
 * every other shop: customers then type their city.
 */
export async function listCheckoutCities(): Promise<string[]> {
  try {
    const { cities } = await sdk.client.fetch<{ cities?: string[] }>("/store/postex/cities", {
      method: "GET",
      next: { tags: ["postex-cities"], revalidate: 3600 },
    })
    return (cities ?? []).map((city) => city.trim()).filter(Boolean)
  } catch {
    return []
  }
}
