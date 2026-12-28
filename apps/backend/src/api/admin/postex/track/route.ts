import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { mergeOrderPostexMetadata } from "../../../../lib/postex-order-metadata"
import { POSTEX_MODULE } from "../../../../modules/postex"
import type PostexModuleService from "../../../../modules/postex/service"
import { isPostexCanceledStatus } from "../../../../modules/postex/utils/canceled-status"
import { postexTrackingUrl } from "../../../../modules/postex/utils/tracking-url"

function queryString(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string" && value.trim()) {
    return value.trim()
  }
  if (Array.isArray(value) && typeof value[0] === "string" && value[0].trim()) {
    return value[0].trim()
  }
  return undefined
}

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const trackingNumber = queryString(
    req.query.tracking_number as string | string[] | undefined
  )
  const orderRef = queryString(
    req.query.order_ref as string | string[] | undefined
  )
  const q = queryString(req.query.q as string | string[] | undefined)

  const lookup = trackingNumber || orderRef || q
  if (!lookup) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Provide tracking_number, order_ref, or q"
    )
  }

  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)

  let shipment =
    (await postex.getShipmentByTracking(lookup)) ||
    (await postex.getShipmentByOrderRef(lookup))

  const cn = shipment?.tracking_number || trackingNumber || lookup

  let track
  try {
    track = await postex.trackRemoteOrder(cn)
  } catch (error) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      error instanceof Error ? error.message : "PostEx track-order failed"
    )
  }

  if (!shipment && track?.trackingNumber) {
    shipment = await postex.getShipmentByTracking(track.trackingNumber)
  }
  if (!shipment && track?.orderRefNumber) {
    shipment = await postex.getShipmentByOrderRef(String(track.orderRefNumber))
  }

  let updated = shipment
  if (shipment && !shipment.canceled_at) {
    updated = await postex.applyTrackUpdate(shipment.id, track)
    await mergeOrderPostexMetadata(req.scope, shipment.order_id, {
      tracking_number: updated.tracking_number,
      tracking_url: postexTrackingUrl(updated.tracking_number),
      status: updated.status,
      status_code: updated.status_code,
      order_ref: updated.order_ref,
      assigned_at: updated.assigned_at,
      canceled_at: updated.canceled_at,
    })
  }

  const canceled = Boolean(
    updated?.canceled_at ||
      isPostexCanceledStatus({
        status: updated?.status || track?.transactionStatus || null,
        status_code: updated?.status_code || null,
        status_history: updated?.status_history || null,
      })
  )

  const resolvedTracking =
    updated?.tracking_number || track?.trackingNumber || cn

  res.json({
    tracking_number: resolvedTracking,
    tracking_url: postexTrackingUrl(resolvedTracking),
    order_id: updated?.order_id || null,
    order_ref:
      updated?.order_ref ||
      (track?.orderRefNumber ? String(track.orderRefNumber) : null),
    status: canceled
      ? "Cancelled"
      : updated?.status || track?.transactionStatus || null,
    status_code: updated?.status_code || null,
    status_history: updated?.status_history || null,
    shipment: updated
      ? {
          ...updated,
          tracking_url: postexTrackingUrl(updated.tracking_number),
          status: canceled ? "Cancelled" : updated.status,
          active: !canceled,
        }
      : null,
    track,
  })
}
