import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { z } from "@medusajs/framework/zod"
import { createAttemptCounter } from "../../../lib/attempt-counter"
import { clientIp } from "../../../lib/client-ip"
import { sendContactMessageWorkflow } from "../../../workflows/smtp/send-contact-message"
import type { PostStoreContactSchema } from "./validators"

const MESSAGES_PER_HOUR = 5
const messages = createAttemptCounter({ prefix: "store:contact:", windowMs: 60 * 60_000 })

/** The contact form: sends the message to the shop's email address. */
export async function POST(
  req: MedusaRequest<z.infer<typeof PostStoreContactSchema>>,
  res: MedusaResponse
) {
  const { website, ...input } = req.validatedBody
  if (website) {
    // Same answer as a real message, so the sender does not learn from it.
    res.json({ ok: true })
    return
  }
  const { count, resetInMs } = await messages.attempt(clientIp(req))
  if (count > MESSAGES_PER_HOUR) {
    res.setHeader("Retry-After", String(Math.max(1, Math.ceil(resetInMs / 1000))))
    res.status(429).json({ message: "Too many messages. Try again later." })
    return
  }
  await sendContactMessageWorkflow(req.scope).run({ input })
  res.json({ ok: true })
}
