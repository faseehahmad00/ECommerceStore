import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"

function isTruthyOneTime(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true"
}

/**
 * When a promotion is marked one-time (`metadata.one_time`), force `limit = 1`
 * so usage cannot exceed a single redemption.
 */
export async function enforceOneTimePromotionLimit(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const body = req.body as
    | {
        limit?: unknown
        metadata?: Record<string, unknown> | null
      }
    | null
    | undefined

  if (!body || typeof body !== "object") {
    next()
    return
  }

  const metadata =
    body.metadata && typeof body.metadata === "object" ? body.metadata : null

  if (metadata && isTruthyOneTime(metadata.one_time)) {
    body.limit = 1
    body.metadata = { ...metadata, one_time: true }
  }

  next()
}
