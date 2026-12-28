import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendReviewRequestsWorkflow } from "../workflows/product-review/send-review-requests"

/** Once a day, ask customers with recently delivered orders for a review. */
export default async function sendReviewRequestsJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    await sendReviewRequestsWorkflow(container).run({ input: {} })
  } catch (error) {
    logger.error(
      `Review request job failed: ${error instanceof Error ? error.message : String(error)}`
    )
  }
}

export const config = {
  name: "send-review-requests",
  // 06:00 UTC
  schedule: "0 6 * * *",
}
