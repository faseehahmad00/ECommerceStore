import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  isBotUserAgent,
  sanitizeStorefrontEvents,
} from "../../../lib/storefront-insights"
import { clientIp } from "../../../lib/client-ip"
import {
  hasValidIngestKey,
  INSIGHTS_INGEST_HEADER,
} from "../../../lib/insights-ingest-key"
import { INSIGHTS_MODULE } from "../../../modules/insights"
import type InsightsModuleService from "../../../modules/insights/service"

/**
 * Flood guard: at most this many batches per IP per minute. Only the
 * storefront server can post here (it signs each call with the ingest key and
 * limits each shopper to 60 batches a minute itself), so this cap stays high.
 */
const BATCHES_PER_MINUTE = 1200
const recent = new Map<string, { start: number; count: number }>()

function overLimit(ip: string): boolean {
  const now = Date.now()
  if (recent.size > 10_000) {
    for (const [key, entry] of recent) {
      if (now - entry.start > 60_000) recent.delete(key)
    }
  }
  const entry = recent.get(ip)
  if (!entry || now - entry.start > 60_000) {
    recent.set(ip, { start: now, count: 1 })
    return false
  }
  entry.count += 1
  return entry.count > BATCHES_PER_MINUTE
}

type InsightsBody = {
  events?: Parameters<typeof sanitizeStorefrontEvents>[0]
}

/**
 * Accepts a batch and answers 202 straight away. The insert runs after the
 * response, so analytics never holds up the storefront request that sent it.
 */
export async function POST(
  req: MedusaRequest<InsightsBody>,
  res: MedusaResponse
) {
  if (!hasValidIngestKey(req.headers[INSIGHTS_INGEST_HEADER])) {
    res.status(401).json({ message: "Unauthorized" })
    return
  }
  const ip = clientIp(req)
  const events = isBotUserAgent(req.headers["user-agent"]) || overLimit(ip)
    ? []
    : sanitizeStorefrontEvents(req.validatedBody?.events)
  res.status(202).json({ ok: true, accepted: events.length })

  if (!events.length) {
    return
  }
  const scope = req.scope
  setImmediate(() => {
    const insights: InsightsModuleService = scope.resolve(INSIGHTS_MODULE)
    insights.recordEvents(events).catch((error: unknown) => {
      try {
        scope
          .resolve(ContainerRegistrationKeys.LOGGER)
          .warn(
            `Insights insert dropped ${events.length} events: ${
              error instanceof Error ? error.message : String(error)
            }`
          )
      } catch {
        // logging must not throw either
      }
    })
  })
}
