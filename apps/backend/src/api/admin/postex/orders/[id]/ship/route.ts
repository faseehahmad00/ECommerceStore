import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { clearAbandonedOrderEdits } from "../../../../../../lib/order-actions"
import { shipPostexOrderWorkflow } from "../../../../../../workflows/postex/ship-postex-order"

type ShipBody = {
  allow_unassigned?: boolean
}

export async function POST(
  req: AuthenticatedMedusaRequest<ShipBody>,
  res: MedusaResponse
) {
  await clearAbandonedOrderEdits(req.scope, req.params.id)
  const { result } = await shipPostexOrderWorkflow(req.scope).run({
    input: {
      order_id: req.params.id,
      created_by: req.auth_context?.actor_id,
      allow_unassigned: Boolean(req.validatedBody?.allow_unassigned),
    },
  })
  res.json(result)
}
