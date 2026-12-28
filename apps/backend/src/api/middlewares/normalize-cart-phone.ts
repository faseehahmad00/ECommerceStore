import { isPostexEnabled } from "../../lib/postex-cities"
import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"

/**
 * Accept 03XXXXXXXXX / +923XXXXXXXXX / 923XXXXXXXXX (spaces/dashes ok)
 * and store as 03xxxxxxxxx so PostEx and the cart share one local format.
 */
export function normalizePkMobileLocal(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "")
  if (/^03\d{9}$/.test(digits)) {
    return digits
  }
  if (/^\+923\d{9}$/.test(digits)) {
    return `0${digits.slice(3)}`
  }
  if (/^923\d{9}$/.test(digits)) {
    return `0${digits.slice(2)}`
  }
  return null
}

/** Digits with an optional +, 6 to 15 of them, as in the E.164 standard. */
export function normalizePhone(input: string): string | null {
  const phone = input.replace(/[\s().-]/g, "")
  return /^\+?\d{6,15}$/.test(phone) ? phone : null
}

function normalizeAddressPhoneInPlace(
  address: Record<string, unknown> | null | undefined,
  pakistanOnly: boolean
): { ok: true } | { ok: false; message: string } {
  if (!address || typeof address !== "object") {
    return { ok: true }
  }
  if (typeof address.phone !== "string" || !address.phone.trim()) {
    return { ok: true }
  }
  const normalized = pakistanOnly
    ? normalizePkMobileLocal(address.phone)
    : normalizePhone(address.phone)
  if (!normalized) {
    return {
      ok: false,
      message: pakistanOnly
        ? "Enter a Pakistani mobile number, e.g. 03001234567 or +923001234567"
        : "Enter a valid phone number, with only digits and an optional + at the start",
    }
  }
  // Mutate in place so Medusa's validatedBody (same nested object) sees it.
  address.phone = normalized
  return { ok: true }
}

function requestBodies(req: MedusaRequest): Record<string, unknown>[] {
  const bodies: Record<string, unknown>[] = []
  const body = req.body as Record<string, unknown> | null | undefined
  if (body && typeof body === "object") {
    bodies.push(body)
  }
  const validated = (
    req as MedusaRequest & { validatedBody?: Record<string, unknown> }
  ).validatedBody
  if (validated && typeof validated === "object" && validated !== body) {
    bodies.push(validated)
  }
  return bodies
}

export async function normalizeCartPhone(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  // PostEx only takes Pakistani mobile numbers.
  const pakistanOnly = await isPostexEnabled(req.scope)
  for (const body of requestBodies(req)) {
    if (typeof body.email === "string" && body.email.trim()) {
      body.email = body.email.trim().toLowerCase()
    }

    if (body.shipping_address && typeof body.shipping_address === "object") {
      const result = normalizeAddressPhoneInPlace(
        body.shipping_address as Record<string, unknown>,
        pakistanOnly
      )
      if (!result.ok) {
        res.status(400).json({ message: result.message })
        return
      }
    }

    if (body.billing_address && typeof body.billing_address === "object") {
      const result = normalizeAddressPhoneInPlace(
        body.billing_address as Record<string, unknown>,
        pakistanOnly
      )
      if (!result.ok) {
        res.status(400).json({ message: result.message })
        return
      }
    }
  }

  next()
}
