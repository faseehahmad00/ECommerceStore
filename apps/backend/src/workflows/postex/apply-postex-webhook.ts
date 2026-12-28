import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { mergeOrderPostexMetadata } from "../../lib/postex-order-metadata"
import { POSTEX_MODULE } from "../../modules/postex"
import type PostexModuleService from "../../modules/postex/service"
import { markDeliveredByCourier } from "../../lib/order-actions"
import { isPostexDeliveredStatus } from "../../modules/postex/utils/delivered-status"
import {
  parsePostexWebhookPayload,
  type ParsedPostexWebhook,
} from "../../modules/postex/utils/webhook-payload"
import { postexTrackingUrl } from "../../modules/postex/utils/tracking-url"
import { sendOrderDeliveredAdminEmailWorkflow } from "../smtp/send-order-delivered-admin-email"

type ApplyPostexWebhookInput = {
  body: unknown
}

export type ApplyPostexWebhookResult = {
  matched: boolean
  reason?: string
  shipment_id?: string
  order_id?: string
  status?: string | null
  parsed: ParsedPostexWebhook
}

const applyPostexWebhookStep = createStep(
  "apply-postex-webhook",
  async (
    input: ApplyPostexWebhookInput,
    { container }
  ): Promise<StepResponse<ApplyPostexWebhookResult>> => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const postex: PostexModuleService = container.resolve(POSTEX_MODULE)
    const parsed = parsePostexWebhookPayload(input.body)

    logger.info(
      `PostEx webhook received tracking=${parsed.trackingNumber || "?"} ref=${
        parsed.orderRefNumber || "?"
      } status=${parsed.status || "?"} code=${parsed.statusCode || "?"}`
    )
    logger.info(
      `PostEx webhook raw payload: ${JSON.stringify(input.body).slice(0, 4000)}`
    )

    if (!parsed.trackingNumber && !parsed.orderRefNumber) {
      return new StepResponse({
        matched: false,
        reason: "missing_tracking_and_ref",
        parsed,
      })
    }

    let shipment = parsed.trackingNumber
      ? await postex.getShipmentByTracking(parsed.trackingNumber)
      : null
    if (!shipment && parsed.orderRefNumber) {
      shipment = await postex.getShipmentByOrderRef(parsed.orderRefNumber)
    }

    if (!shipment) {
      logger.warn(
        `PostEx webhook: no local shipment for tracking=${
          parsed.trackingNumber || "?"
        } ref=${parsed.orderRefNumber || "?"}`
      )
      return new StepResponse({
        matched: false,
        reason: "shipment_not_found",
        parsed,
      })
    }

    const wasDelivered = isPostexDeliveredStatus({
      status: shipment.status,
      status_code: shipment.status_code,
    })

    const updated = await postex.applyWebhookUpdate(shipment.id, parsed)
    const trackingUrl = postexTrackingUrl(updated.tracking_number)

    await mergeOrderPostexMetadata(container, shipment.order_id, {
      tracking_number: updated.tracking_number,
      tracking_url: trackingUrl,
      status: updated.status,
      status_code: updated.status_code,
      order_ref: updated.order_ref,
      assigned_at: updated.assigned_at,
      canceled_at: updated.canceled_at,
      last_webhook_at: new Date().toISOString(),
      last_webhook_status: updated.status,
    })

    const isDelivered = isPostexDeliveredStatus({
      status: updated.status,
      status_code: updated.status_code,
    })

    if (isDelivered && !wasDelivered) {
      try {
        await markDeliveredByCourier(container, updated.order_id)
      } catch (error) {
        logger.error(
          `PostEx delivered: could not mark order ${updated.order_id} delivered: ${
            error instanceof Error ? error.message : String(error)
          }`
        )
      }
      try {
        await sendOrderDeliveredAdminEmailWorkflow(container).run({
          input: {
            order_id: updated.order_id,
            tracking_number: updated.tracking_number,
            tracking_url: trackingUrl,
            postex_status: updated.status,
          },
        })
      } catch (error) {
        logger.error(
          `PostEx delivered admin email failed for order ${updated.order_id}: ${
            error instanceof Error ? error.message : String(error)
          }`
        )
      }
    }

    logger.info(
      `PostEx webhook applied shipment=${updated.id} order=${updated.order_id} status=${
        updated.status || "?"
      } code=${updated.status_code || "?"}`
    )

    return new StepResponse({
      matched: true,
      shipment_id: updated.id,
      order_id: updated.order_id,
      status: updated.status,
      parsed,
    })
  }
)

export const applyPostexWebhookWorkflow = createWorkflow(
  "apply-postex-webhook",
  (input: ApplyPostexWebhookInput) => {
    const result = applyPostexWebhookStep(input)
    return new WorkflowResponse(result)
  }
)
