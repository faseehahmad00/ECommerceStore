import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { mergeOrderPostexMetadata } from "../../../../../../lib/postex-order-metadata"
import { POSTEX_MODULE } from "../../../../../../modules/postex"
import type PostexModuleService from "../../../../../../modules/postex/service"
import { isPostexCanceledStatus } from "../../../../../../modules/postex/utils/canceled-status"
import { postexTrackingUrl } from "../../../../../../modules/postex/utils/tracking-url"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const orderId = req.params.id
  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)
  const shipment = await postex.getLatestShipmentForOrder(orderId)
  if (!shipment) {
    res.json({ shipment: null, track: null })
    return
  }

  const track = await postex.trackRemoteOrder(shipment.tracking_number)
  const updated = shipment.canceled_at
    ? shipment
    : await postex.applyTrackUpdate(shipment.id, track)

  await mergeOrderPostexMetadata(req.scope, orderId, {
    tracking_number: updated.tracking_number,
    tracking_url: postexTrackingUrl(updated.tracking_number),
    status: updated.status,
    status_code: updated.status_code,
    order_ref: updated.order_ref,
    assigned_at: updated.assigned_at,
    canceled_at: updated.canceled_at,
  })

  const canceled = Boolean(
    updated.canceled_at ||
      isPostexCanceledStatus({
        status: updated.status,
        status_code: updated.status_code,
        status_history: updated.status_history,
      })
  )

  res.json({
    shipment: {
      ...updated,
      tracking_url: postexTrackingUrl(updated.tracking_number),
      status: canceled ? "Cancelled" : updated.status,
      active: !canceled,
    },
    track,
  })
}
