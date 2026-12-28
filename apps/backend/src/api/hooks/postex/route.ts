import type {
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { POSTEX_MODULE } from "../../../modules/postex"
import type PostexModuleService from "../../../modules/postex/service"
import {
  applyPostexWebhookWorkflow,
  type ApplyPostexWebhookResult,
} from "../../../workflows/postex/apply-postex-webhook"

export const AUTHENTICATE = false

function headerValue(
  headers: MedusaRequest["headers"],
  key: string
): string | undefined {
  const direct = headers[key.toLowerCase()]
  if (typeof direct === "string") {
    return direct
  }
  if (Array.isArray(direct) && typeof direct[0] === "string") {
    return direct[0]
  }
  return undefined
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)

  const auth = await postex.getWebhookAuth()
  if (!auth.headerValue) {
    logger.warn("PostEx webhook rejected: webhook header value not configured")
    res.status(503).json({
      message: "PostEx webhook secret is not configured in admin settings",
    })
    return
  }

  const provided = headerValue(req.headers, auth.headerKey)
  if (!provided || provided !== auth.headerValue) {
    logger.warn(
      `PostEx webhook rejected: invalid or missing header ${auth.headerKey}`
    )
    res.status(401).json({ message: "Unauthorized" })
    return
  }

  const body = req.body ?? {}

  try {
    const { result } = await applyPostexWebhookWorkflow(req.scope).run({
      input: { body },
    })
    const payload = result as ApplyPostexWebhookResult
    res.status(200).json({
      ok: true,
      matched: payload.matched,
      reason: payload.reason,
      shipment_id: payload.shipment_id,
      order_id: payload.order_id,
      status: payload.status,
      // Avoid echoing full raw payload back to PostEx
      parsed: {
        trackingNumber: payload.parsed?.trackingNumber ?? null,
        orderRefNumber: payload.parsed?.orderRefNumber ?? null,
        status: payload.parsed?.status ?? null,
        statusCode: payload.parsed?.statusCode ?? null,
      },
    })
  } catch (error) {
    logger.error(
      `PostEx webhook handler failed: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    res.status(500).json({ message: "Webhook processing failed" })
  }
}

/** Health / misconfiguration check for PostEx portal URL tests. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)
  const settings = await postex.getSettings()
  res.status(200).json({
    ok: true,
    service: "postex-webhook",
    webhook_configured: Boolean(settings?.has_webhook_secret),
    header_key: settings?.webhook_header_key || "x-postex-webhook",
  })
}
