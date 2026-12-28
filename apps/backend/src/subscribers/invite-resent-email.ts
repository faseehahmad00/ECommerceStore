import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendInviteEmail } from "./invite-email"

export default async function inviteResentEmailHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    await sendInviteEmail(container, data.id, "resent")
  } catch (error) {
    logger.error(
      `invite.resent email failed for ${data.id}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    throw error
  }
}

export const config: SubscriberConfig = {
  event: "invite.resent",
}
