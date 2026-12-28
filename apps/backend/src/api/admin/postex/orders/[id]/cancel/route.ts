import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { cancelPostexShipmentWorkflow } from "../../../../../../workflows/postex/cancel-postex-shipment"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const { result } = await cancelPostexShipmentWorkflow(req.scope).run({
    input: { order_id: req.params.id },
  })
  res.json(result)
}
