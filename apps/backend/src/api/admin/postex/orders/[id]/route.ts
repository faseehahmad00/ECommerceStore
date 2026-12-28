import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { POSTEX_MODULE } from "../../../../../modules/postex"
import type PostexModuleService from "../../../../../modules/postex/service"
import { isPostexCanceledStatus } from "../../../../../modules/postex/utils/canceled-status"
import { postexTrackingUrl } from "../../../../../modules/postex/utils/tracking-url"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const orderId = req.params.id
  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)

  const [shipment, addresses] = await Promise.all([
    postex.getLatestShipmentForOrder(orderId),
    postex.listPickupAddresses().catch(() => []),
  ])

  const canceled = Boolean(
    shipment &&
      (shipment.canceled_at ||
        isPostexCanceledStatus({
          status: shipment.status,
          status_code: shipment.status_code,
          status_history: shipment.status_history,
        }))
  )

  res.json({
    shipment: shipment
      ? {
          ...shipment,
          tracking_url: postexTrackingUrl(shipment.tracking_number),
          status: canceled ? "Cancelled" : shipment.status,
          active: !canceled,
        }
      : null,
    pickup_addresses: addresses,
  })
}
