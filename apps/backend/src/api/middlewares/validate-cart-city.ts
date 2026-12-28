import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { matchPostexCity, postexCities } from "../../lib/postex-cities"

function canonicalizeAddressCityInPlace(
  address: Record<string, unknown> | null | undefined,
  cities: string[]
): { ok: true } | { ok: false; message: string } {
  if (!address || typeof address !== "object") {
    return { ok: true }
  }
  if (typeof address.city !== "string" || !address.city.trim()) {
    return { ok: true }
  }
  const matched = matchPostexCity(address.city, cities)
  if (!matched) {
    return {
      ok: false,
      message:
        "Select a delivery city from the list. Free-text city names are not accepted.",
    }
  }
  // Mutate in place so Medusa's validatedBody sees the PostEx spelling.
  address.city = matched
  return { ok: true }
}

export async function validateCartCity(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const bodies: Record<string, unknown>[] = []
  const body = (req.body || {}) as Record<string, unknown>
  if (body && typeof body === "object") {
    bodies.push(body)
  }
  const validated = (
    req as MedusaRequest & { validatedBody?: Record<string, unknown> }
  ).validatedBody
  if (validated && typeof validated === "object" && validated !== body) {
    bodies.push(validated)
  }

  const needsCheck = bodies.some((candidate) => {
    const shipping = candidate.shipping_address
    const billing = candidate.billing_address
    return (
      (shipping &&
        typeof shipping === "object" &&
        typeof (shipping as { city?: unknown }).city === "string") ||
      (billing &&
        typeof billing === "object" &&
        typeof (billing as { city?: unknown }).city === "string")
    )
  })

  if (!needsCheck) {
    next()
    return
  }

  // Any city is fine unless PostEx, which only knows its own list, is set up.
  const cities = await postexCities(req.scope)
  if (!cities.length) {
    next()
    return
  }

  for (const candidate of bodies) {
    const shipping = candidate.shipping_address
    const billing = candidate.billing_address

    if (shipping && typeof shipping === "object") {
      const result = canonicalizeAddressCityInPlace(
        shipping as Record<string, unknown>,
        cities
      )
      if (!result.ok) {
        res.status(400).json({ message: result.message })
        return
      }
    }

    if (billing && typeof billing === "object") {
      const result = canonicalizeAddressCityInPlace(
        billing as Record<string, unknown>,
        cities
      )
      if (!result.ok) {
        res.status(400).json({ message: result.message })
        return
      }
    }
  }

  next()
}
