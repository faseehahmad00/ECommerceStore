import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import {
  INSIGHT_DEVICES,
  INSIGHT_EVENT_TYPES,
  INSIGHT_LOCALES,
  likeTerm,
  parseInsightDayRange,
} from "../../../lib/storefront-insights"
import { storeTimezone } from "../../../lib/store-profile"
import { INSIGHTS_MODULE } from "../../../modules/insights"
import type InsightsModuleService from "../../../modules/insights/service"

function queryValue(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value.trim() || undefined
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0].trim() || undefined
  }
  return undefined
}

const SORTABLE = new Set(["created_at", "type", "path", "source", "device"])

/**
 * GET /admin/insights — the raw event log, filtered and paginated.
 * Dashboard numbers come from /admin/insights/overview.
 */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const range = parseInsightDayRange(queryValue(req.query.from), queryValue(req.query.to))
  const type = queryValue(req.query.type)
  const device = queryValue(req.query.device)
  const locale = queryValue(req.query.locale)
  const source = queryValue(req.query.source)
  const visitorId = queryValue(req.query.visitor_id)
  const sessionId = queryValue(req.query.session_id)
  const q = queryValue(req.query.q)
  const sortRaw = queryValue(req.query.sort) || "created_at"
  const sort = SORTABLE.has(sortRaw) ? sortRaw : "created_at"
  const order = queryValue(req.query.order) === "asc" ? "ASC" : "DESC"
  const limit = Math.min(Math.max(Number(queryValue(req.query.limit)) || 50, 1), 200)
  const offset = Math.max(Number(queryValue(req.query.offset)) || 0, 0)

  const filters: Record<string, unknown> = {
    created_at: { $gte: range.fromDate, $lte: range.toDate },
  }
  if (type && (INSIGHT_EVENT_TYPES as readonly string[]).includes(type)) {
    filters.type = type
  }
  if (device && (INSIGHT_DEVICES as readonly string[]).includes(device)) {
    filters.device = device
  }
  if (locale && (INSIGHT_LOCALES as readonly string[]).includes(locale)) {
    filters.locale = locale
  }
  if (source) {
    filters.source = source.toLowerCase()
  }
  if (visitorId) {
    filters.visitor_id = visitorId
  }
  if (sessionId) {
    filters.session_id = sessionId
  }
  const term = likeTerm(q)
  if (term) {
    filters.$or = [
      { path: { $ilike: term } },
      { message: { $ilike: term } },
      { product_handle: { $ilike: term } },
      { title: { $ilike: term } },
      { visitor_id: { $ilike: term } },
      { session_id: { $ilike: term } },
      { order_id: { $ilike: term } },
    ]
  }

  const insights: InsightsModuleService = req.scope.resolve(INSIGHTS_MODULE)
  const [events, count] = await insights.listAndCountStorefrontEvents(filters, {
    take: limit,
    skip: offset,
    order: { [sort]: order, ...(sort === "created_at" ? {} : { created_at: "DESC" }) },
  })

  res.setHeader("Cache-Control", "private, no-store")
  res.json({
    timezone: storeTimezone(),
    from: range.from,
    to: range.to,
    events,
    count,
    limit,
    offset,
  })
}
