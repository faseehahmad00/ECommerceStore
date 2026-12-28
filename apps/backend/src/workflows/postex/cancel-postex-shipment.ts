import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { mergeOrderPostexMetadata } from "../../lib/postex-order-metadata"
import { POSTEX_MODULE } from "../../modules/postex"
import type PostexModuleService from "../../modules/postex/service"

export type CancelPostexShipmentInput = {
  order_id: string
}

const cancelPostexShipmentStep = createStep(
  "cancel-postex-shipment",
  async (input: CancelPostexShipmentInput, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const postex: PostexModuleService = container.resolve(POSTEX_MODULE)

    const shipment = await postex.getActiveShipmentForOrder(input.order_id)
    if (!shipment) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "No active PostEx shipment linked to this order"
      )
    }

    try {
      await postex.cancelRemoteOrder(shipment.tracking_number)
    } catch (error) {
      logger.error(
        `PostEx cancel failed for ${shipment.tracking_number}: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
      throw error
    }

    const updated = await postex.markShipmentCanceled(shipment.id)

    await mergeOrderPostexMetadata(container, input.order_id, {
      tracking_number: updated.tracking_number,
      status: updated.status,
      canceled_at: updated.canceled_at,
    })

    return new StepResponse({ shipment: updated })
  }
)

export const cancelPostexShipmentWorkflow = createWorkflow(
  "cancel-postex-shipment",
  (input: CancelPostexShipmentInput) => {
    const result = cancelPostexShipmentStep(input)
    return new WorkflowResponse(result)
  }
)
