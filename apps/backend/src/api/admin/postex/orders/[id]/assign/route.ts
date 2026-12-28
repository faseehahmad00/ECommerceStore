import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { changeOrderStatus, currentOrderStatus } from "../../../../../../lib/order-actions"
import { assignPostexOrderWorkflow } from "../../../../../../workflows/postex/assign-postex-order"

type AssignBody = {
  pickup_address_code?: string
}

export async function POST(
  req: AuthenticatedMedusaRequest<AssignBody>,
  res: MedusaResponse
) {
  const { result } = await assignPostexOrderWorkflow(req.scope).run({
    input: {
      order_id: req.params.id,
      pickup_address_code: req.validatedBody?.pickup_address_code,
    },
  })

  // Booking a parcel with PostEx means it is on its way: mark the order
  // shipped (tracking is added to the customer's shipped email).
  let status: string | null = null
  let warning: string | null = null
  try {
    if ((await currentOrderStatus(req.scope, req.params.id, { courier: false })) === "new") {
      status = (
        await changeOrderStatus(req.scope, req.params.id, "shipped", req.auth_context?.actor_id)
      ).status
    }
  } catch (error) {
    warning = `Booked with PostEx, but the order could not be marked shipped: ${
      error instanceof Error ? error.message : String(error)
    }`
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`Order ${req.params.id}: ${warning}`)
  }
  res.json({ ...(result as object), order_status: status, warning })
}
