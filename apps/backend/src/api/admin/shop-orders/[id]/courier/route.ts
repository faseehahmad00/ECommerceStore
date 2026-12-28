import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { setCustomCourier, type CustomCourier } from "../../../../../lib/order-actions"

/** Save another courier's name and tracking; a new order is marked shipped. */
export async function POST(
  req: AuthenticatedMedusaRequest<Partial<CustomCourier>>,
  res: MedusaResponse
) {
  const body = (req.body || {}) as Partial<CustomCourier>
  const result = await setCustomCourier(
    req.scope,
    req.params.id,
    {
      name: body.name,
      tracking_number: body.tracking_number,
      tracking_url: body.tracking_url,
    },
    req.auth_context?.actor_id
  )
  res.json(result)
}
