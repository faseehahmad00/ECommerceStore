import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { changeOrderStatus } from "../../../../lib/order-actions"
import { isOrderStatus, type OrderStatus } from "../../../../lib/order-status"

const MAX_BULK_ORDERS = 100

type BulkResult = {
  id: string
  ok: boolean
  status?: OrderStatus
  warnings?: string[]
  error?: string
}

/**
 * Mark several orders shipped, delivered or cancelled. Orders are changed
 * one at a time (each books fulfilments, PostEx and emails), and one order
 * failing does not stop the rest: every order gets its own result.
 */
export async function POST(
  req: AuthenticatedMedusaRequest<{ ids?: string[]; status?: string }>,
  res: MedusaResponse
) {
  const body = (req.body || {}) as { ids?: unknown; status?: unknown }
  const status = body.status
  if (!isOrderStatus(status) || status === "new") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Status must be shipped, delivered or cancelled."
    )
  }
  const ids = Array.isArray(body.ids)
    ? [...new Set(body.ids.filter((id): id is string => typeof id === "string" && /^order_[A-Za-z0-9]+$/.test(id)))]
    : []
  if (!ids.length) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Choose at least one order.")
  }
  if (ids.length > MAX_BULK_ORDERS) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Change at most ${MAX_BULK_ORDERS} orders at a time.`
    )
  }

  const results: BulkResult[] = []
  for (const id of ids) {
    try {
      const result = await changeOrderStatus(req.scope, id, status, req.auth_context?.actor_id)
      results.push({ id, ok: true, status: result.status, warnings: result.warnings })
    } catch (error) {
      results.push({
        id,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
  res.json({
    results,
    updated: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
  })
}
