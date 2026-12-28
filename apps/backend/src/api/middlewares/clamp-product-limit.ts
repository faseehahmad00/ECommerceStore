import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"

export const MAX_STORE_PRODUCT_LIMIT = 50

function clampLimitValue(raw: unknown): string {
  const parsed = Number(Array.isArray(raw) ? raw[0] : raw)
  const limit = Number.isFinite(parsed) && parsed > 0 ? parsed : 20
  return String(Math.min(limit, MAX_STORE_PRODUCT_LIMIT))
}

/**
 * N-22: mutate `req.query.limit` in place (do not replace the query object)
 * so core routes that already hold a reference still see the clamp.
 */
export async function clampStoreProductLimit(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (!req.query || typeof req.query !== "object") {
    next()
    return
  }
  ;(req.query as Record<string, unknown>).limit = clampLimitValue(
    (req.query as Record<string, unknown>).limit
  )
  next()
}

/**
 * Re-clamp after Medusa may copy query into `validatedQuery`, so both the
 * raw query bag and the validated bag stay ≤ MAX_STORE_PRODUCT_LIMIT.
 */
export async function clampStoreProductLimitAgain(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const q = req.query as Record<string, unknown> | undefined
  if (q && "limit" in q) {
    q.limit = clampLimitValue(q.limit)
  }
  const extended = req as MedusaRequest & {
    validatedQuery?: Record<string, unknown>
    listConfig?: { take?: number; skip?: number }
    queryConfig?: { pagination?: { take?: number } }
    remoteQueryConfig?: { pagination?: { take?: number } }
  }
  if (extended.validatedQuery && "limit" in extended.validatedQuery) {
    const n = Number(extended.validatedQuery.limit)
    if (Number.isFinite(n) && n > MAX_STORE_PRODUCT_LIMIT) {
      extended.validatedQuery.limit = MAX_STORE_PRODUCT_LIMIT
    }
  }
  if (
    extended.listConfig &&
    typeof extended.listConfig.take === "number" &&
    extended.listConfig.take > MAX_STORE_PRODUCT_LIMIT
  ) {
    extended.listConfig.take = MAX_STORE_PRODUCT_LIMIT
  }
  for (const cfg of [extended.queryConfig, extended.remoteQueryConfig]) {
    const take = cfg?.pagination?.take
    if (typeof take === "number" && take > MAX_STORE_PRODUCT_LIMIT) {
      cfg!.pagination!.take = MAX_STORE_PRODUCT_LIMIT
    }
  }
  next()
}
