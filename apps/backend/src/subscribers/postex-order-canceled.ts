import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { POSTEX_MODULE } from "../modules/postex"
import type PostexModuleService from "../modules/postex/service"
import { cancelPostexShipmentWorkflow } from "../workflows/postex/cancel-postex-shipment"

export default async function postexOrderCanceledHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const postex: PostexModuleService = container.resolve(POSTEX_MODULE)

  try {
    const active = await postex.getActiveShipmentForOrder(data.id)
    if (!active) {
      return
    }

    await cancelPostexShipmentWorkflow(container).run({
      input: { order_id: data.id },
    })
    logger.info(
      `Canceled PostEx shipment ${active.tracking_number} after Medusa order ${data.id} cancel`
    )
  } catch (error) {
    logger.error(
      `postex order.canceled sync failed for ${data.id}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }
}

export const config: SubscriberConfig = {
  event: "order.canceled",
}
