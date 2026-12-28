import { storeTimezone } from "../../../../lib/store-profile"
import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  breakdown,
  errorGroups,
  filterOptions,
  hourly,
  kpis,
  orderBreakdown,
  searches,
  series,
  topPages,
  topProducts,
  type EventFilters,
  type OrderFilters,
} from "../../../../lib/insights-queries"
import {
  INSIGHT_DEVICES,
  INSIGHT_LOCALES,
  parseGranularity,
  parseInsightDayRange,
  previousRange,
} from "../../../../lib/storefront-insights"

function queryValue(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value.trim() || undefined
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0].trim() || undefined
  }
  return undefined
}

function allowed<T extends string>(value: string | undefined, list: readonly T[]) {
  return value && (list as readonly string[]).includes(value) ? (value as T) : undefined
}

/**
 * GET /admin/insights/overview — every dashboard aggregate for a date range,
 * with the previous period for comparison. All counting happens in SQL.
 */
/**
 * Runs the dashboard's queries four at a time, so one dashboard load never
 * takes most of the database pool away from the shop.
 */
async function inBatches<T extends unknown[]>(
  tasks: { [K in keyof T]: () => Promise<T[K]> }
): Promise<T> {
  const results: unknown[] = []
  for (let i = 0; i < tasks.length; i += 4) {
    results.push(...(await Promise.all(tasks.slice(i, i + 4).map((task) => task()))))
  }
  return results as T
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const range = parseInsightDayRange(queryValue(req.query.from), queryValue(req.query.to))
  const granularity = parseGranularity(queryValue(req.query.granularity), range.days)
  const previous = previousRange(range)

  const ef: EventFilters = {
    device: allowed(queryValue(req.query.device), INSIGHT_DEVICES),
    locale: allowed(queryValue(req.query.locale), INSIGHT_LOCALES),
    source: queryValue(req.query.source)?.toLowerCase().slice(0, 80),
    country: queryValue(req.query.country)?.toUpperCase().slice(0, 2),
  }
  const of: OrderFilters = {
    payment: queryValue(req.query.payment)?.slice(0, 40),
    city: queryValue(req.query.city)?.slice(0, 80),
  }

  const pg = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const [
    current,
    prior,
    points,
    priorPoints,
    products,
    pages,
    searchRows,
    sources,
    campaigns,
    devices,
    locales,
    countries,
    payments,
    cities,
    hours,
    errors,
    options,
  ] = await inBatches([
    () => kpis(pg, range, ef, of),
    () => kpis(pg, previous, ef, of),
    () => series(pg, range, granularity, ef, of),
    () => series(pg, previous, granularity, ef, of),
    () => topProducts(pg, range, ef, of),
    () => topPages(pg, range, ef),
    () => searches(pg, range, ef),
    () => breakdown(pg, range, ef, "source", "direct"),
    () => breakdown(pg, range, ef, "campaign", "(none)"),
    () => breakdown(pg, range, ef, "device", "unknown"),
    () => breakdown(pg, range, ef, "locale", "unknown"),
    () => breakdown(pg, range, ef, "country", "unknown"),
    () => orderBreakdown(pg, range, of, "payment"),
    () => orderBreakdown(pg, range, of, "city"),
    () => hourly(pg, range, ef, of),
    () => errorGroups(pg, range, ef),
    () => filterOptions(pg, range),
  ])

  res.setHeader("Cache-Control", "private, no-store")
  res.json({
    timezone: storeTimezone(),
    range: { from: range.from, to: range.to, days: range.days },
    previous: { from: previous.from, to: previous.to },
    granularity,
    filters: { ...ef, ...of },
    kpis: current,
    previous_kpis: prior,
    series: points,
    previous_series: priorPoints,
    funnel: [
      { step: "Sessions", value: current.sessions },
      { step: "Viewed a product", value: current.product_sessions },
      { step: "Added to cart", value: current.cart_sessions },
      { step: "Started checkout", value: current.checkout_sessions },
      { step: "Completed an order", value: current.tracked_orders },
    ],
    products,
    pages,
    searches: searchRows,
    sources,
    campaigns,
    devices,
    locales,
    countries,
    payments,
    cities,
    hourly: hours,
    errors,
    options,
  })
}
