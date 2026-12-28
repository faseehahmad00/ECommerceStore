import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { changeOrderStatus } from "../../../../../lib/order-actions"
import { isOrderStatus } from "../../../../../lib/order-status"

/** Mark an order shipped, delivered or cancelled. */
export async function POST(
  req: AuthenticatedMedusaRequest<{ status?: string }>,
  res: MedusaResponse
) {
  const status = (req.body as { status?: unknown } | undefined)?.status
  if (!isOrderStatus(status) || status === "new") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Status must be shipped, delivered or cancelled."
    )
  }
  const result = await changeOrderStatus(
    req.scope,
    req.params.id,
    status,
    req.auth_context?.actor_id
  )
  res.json(result)
}
