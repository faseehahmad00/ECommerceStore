import { storeName, storeTimezone } from "./store-profile"
import {
  eachBucket,
  type InsightGranularity,
  type InsightRange,
} from "./storefront-insights"

/**
 * Dashboard aggregates, computed in Postgres so numbers are exact for any
 * range (no row caps). Traffic comes from storefront_event; orders and
 * revenue come from Medusa's own order tables, so they match the Orders page.
 */

type Knex = {
  raw: (sql: string, bindings?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
}

export type EventFilters = {
  device?: string
  locale?: string
  source?: string
  country?: string
}

export type OrderFilters = {
  payment?: string
  city?: string
}

const VIEW_TYPES = "('page_view','product_view')"

/** Page titles end in " | Store name", which says nothing in a list of pages. */
function stripStoreName(title: string) {
  const suffix = ` | ${storeName()}`
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title
}

function num(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function eventWhere(range: InsightRange, filters: EventFilters, alias = "e") {
  const clauses = [
    `${alias}.deleted_at IS NULL`,
    `${alias}.created_at >= ?`,
    `${alias}.created_at <= ?`,
  ]
  const bindings: unknown[] = [range.fromDate, range.toDate]
  if (filters.device) {
    clauses.push(`${alias}.device = ?`)
    bindings.push(filters.device)
  }
  if (filters.locale) {
    clauses.push(`${alias}.locale = ?`)
    bindings.push(filters.locale)
  }
  if (filters.source) {
    clauses.push(`coalesce(${alias}.source, 'direct') = ?`)
    bindings.push(filters.source)
  }
  if (filters.country) {
    clauses.push(`${alias}.country = ?`)
    bindings.push(filters.country)
  }
  return { sql: clauses.join(" AND "), bindings }
}

const PAYMENT_SQL = `coalesce(nullif(o.metadata->>'payment_method', ''), 'cod')`
const CITY_SQL = `initcap(lower(trim(coalesce(a.city, 'Unknown'))))`
const REVENUE_SQL = `coalesce((s.totals->>'current_order_total')::numeric, 0)`

function orderFrom() {
  return `"order" o
    JOIN order_summary s ON s.order_id = o.id AND s.version = o.version AND s.deleted_at IS NULL
    LEFT JOIN order_address a ON a.id = o.shipping_address_id`
}

function orderWhere(
  range: InsightRange,
  filters: OrderFilters,
  { includeCanceled = false } = {}
) {
  const clauses = [
    "o.deleted_at IS NULL",
    "o.is_draft_order = false",
    "o.created_at >= ?",
    "o.created_at <= ?",
  ]
  if (!includeCanceled) {
    clauses.push(`o.canceled_at IS NULL AND coalesce(o.metadata->>'store_status', '') <> 'cancelled'`)
  }
  const bindings: unknown[] = [range.fromDate, range.toDate]
  if (filters.payment) {
    clauses.push(`${PAYMENT_SQL} = ?`)
    bindings.push(filters.payment)
  }
  if (filters.city) {
    clauses.push(`lower(trim(a.city)) = lower(trim(?))`)
    bindings.push(filters.city)
  }
  return { sql: clauses.join(" AND "), bindings }
}

export type Kpis = {
  visitors: number
  new_visitors: number
  sessions: number
  pageviews: number
  product_views: number
  bounce_rate: number
  pages_per_session: number
  product_sessions: number
  cart_sessions: number
  checkout_sessions: number
  tracked_orders: number
  searches: number
  errors: number
  orders: number
  revenue: number
  aov: number
  customers: number
  canceled_orders: number
  conversion_rate: number
}

export async function kpis(
  pg: Knex,
  range: InsightRange,
  ef: EventFilters,
  of: OrderFilters
): Promise<Kpis> {
  const w = eventWhere(range, ef)
  const [{ rows: ev }, { rows: bounce }, { rows: ord }, { rows: canceled }] =
    await Promise.all([
      pg.raw(
        `SELECT
          count(DISTINCT e.visitor_id) AS visitors,
          count(DISTINCT e.visitor_id) FILTER (WHERE e.type = 'visitor_new') AS new_visitors,
          count(DISTINCT e.session_id) AS sessions,
          count(*) FILTER (WHERE e.type IN ${VIEW_TYPES}) AS pageviews,
          count(*) FILTER (WHERE e.type = 'product_view') AS product_views,
          count(DISTINCT e.session_id) FILTER (WHERE e.type = 'product_view') AS product_sessions,
          count(DISTINCT e.session_id) FILTER (WHERE e.type = 'add_to_cart') AS cart_sessions,
          count(DISTINCT e.session_id) FILTER (WHERE e.type = 'checkout_started') AS checkout_sessions,
          count(DISTINCT coalesce(e.order_id, e.session_id)) FILTER (WHERE e.type = 'checkout_completed') AS tracked_orders,
          count(*) FILTER (WHERE e.type = 'search') AS searches,
          count(*) FILTER (WHERE e.type = 'error') AS errors
        FROM storefront_event e WHERE ${w.sql}`,
        w.bindings
      ),
      pg.raw(
        `SELECT
          count(*) AS sessions,
          count(*) FILTER (WHERE views <= 1) AS bounced
        FROM (
          SELECT e.session_id, count(*) FILTER (WHERE e.type IN ${VIEW_TYPES}) AS views
          FROM storefront_event e WHERE ${w.sql}
          GROUP BY e.session_id
        ) t WHERE views > 0`,
        w.bindings
      ),
      (() => {
        const o = orderWhere(range, of)
        return pg.raw(
          `SELECT count(*) AS orders,
            coalesce(sum(${REVENUE_SQL}), 0) AS revenue,
            count(DISTINCT coalesce(o.customer_id, lower(o.email))) AS customers
          FROM ${orderFrom()} WHERE ${o.sql}`,
          o.bindings
        )
      })(),
      (() => {
        const o = orderWhere(range, of, { includeCanceled: true })
        return pg.raw(
          `SELECT count(*) AS canceled FROM ${orderFrom()} WHERE ${o.sql} AND (o.canceled_at IS NOT NULL OR o.metadata->>'store_status' = 'cancelled')`,
          o.bindings
        )
      })(),
    ])

  const e = ev[0] || {}
  const b = bounce[0] || {}
  const r = ord[0] || {}
  const sessions = num(e.sessions)
  const orders = num(r.orders)
  const revenue = num(r.revenue)
  const viewSessions = num(b.sessions)
  return {
    visitors: num(e.visitors),
    new_visitors: num(e.new_visitors),
    sessions,
    pageviews: num(e.pageviews),
    product_views: num(e.product_views),
    bounce_rate: viewSessions ? num(b.bounced) / viewSessions : 0,
    pages_per_session: viewSessions ? num(e.pageviews) / viewSessions : 0,
    product_sessions: num(e.product_sessions),
    cart_sessions: num(e.cart_sessions),
    checkout_sessions: num(e.checkout_sessions),
    tracked_orders: num(e.tracked_orders),
    searches: num(e.searches),
    errors: num(e.errors),
    orders,
    revenue,
    aov: orders ? revenue / orders : 0,
    customers: num(r.customers),
    canceled_orders: num(canceled[0]?.canceled),
    conversion_rate: sessions ? Math.min(orders / sessions, 1) : 0,
  }
}

export type SeriesPoint = {
  bucket: string
  visitors: number
  sessions: number
  pageviews: number
  cart_sessions: number
  checkout_sessions: number
  errors: number
  orders: number
  revenue: number
}

export async function series(
  pg: Knex,
  range: InsightRange,
  granularity: InsightGranularity,
  ef: EventFilters,
  of: OrderFilters
): Promise<SeriesPoint[]> {
  const w = eventWhere(range, ef)
  const o = orderWhere(range, of)
  const trunc = (col: string) =>
    `to_char(date_trunc('${granularity}', ${col} AT TIME ZONE '${storeTimezone()}'), 'YYYY-MM-DD')`
  const [{ rows: ev }, { rows: ord }] = await Promise.all([
    pg.raw(
      `SELECT ${trunc("e.created_at")} AS bucket,
        count(DISTINCT e.visitor_id) AS visitors,
        count(DISTINCT e.session_id) AS sessions,
        count(*) FILTER (WHERE e.type IN ${VIEW_TYPES}) AS pageviews,
        count(DISTINCT e.session_id) FILTER (WHERE e.type = 'add_to_cart') AS cart_sessions,
        count(DISTINCT e.session_id) FILTER (WHERE e.type = 'checkout_started') AS checkout_sessions,
        count(*) FILTER (WHERE e.type = 'error') AS errors
      FROM storefront_event e WHERE ${w.sql}
      GROUP BY 1`,
      w.bindings
    ),
    pg.raw(
      `SELECT ${trunc("o.created_at")} AS bucket,
        count(*) AS orders,
        coalesce(sum(${REVENUE_SQL}), 0) AS revenue
      FROM ${orderFrom()} WHERE ${o.sql}
      GROUP BY 1`,
      o.bindings
    ),
  ])
  const evMap = new Map(ev.map((row) => [String(row.bucket), row]))
  const ordMap = new Map(ord.map((row) => [String(row.bucket), row]))
  return eachBucket(range.from, range.to, granularity).map((bucket) => {
    const e = evMap.get(bucket) || {}
    const r = ordMap.get(bucket) || {}
    return {
      bucket,
      visitors: num(e.visitors),
      sessions: num(e.sessions),
      pageviews: num(e.pageviews),
      cart_sessions: num(e.cart_sessions),
      checkout_sessions: num(e.checkout_sessions),
      errors: num(e.errors),
      orders: num(r.orders),
      revenue: num(r.revenue),
    }
  })
}

export async function topProducts(
  pg: Knex,
  range: InsightRange,
  ef: EventFilters,
  of: OrderFilters,
  limit = 100
) {
  const w = eventWhere(range, ef)
  const o = orderWhere(range, of)
  const [{ rows: ev }, { rows: sold }] = await Promise.all([
    pg.raw(
      `SELECT e.product_handle AS handle,
        max(e.title) FILTER (WHERE e.type = 'product_view') AS title,
        count(*) FILTER (WHERE e.type = 'product_view') AS views,
        count(DISTINCT e.visitor_id) FILTER (WHERE e.type = 'product_view') AS viewers,
        count(DISTINCT e.session_id) FILTER (WHERE e.type = 'add_to_cart') AS add_sessions,
        coalesce(sum(e.quantity) FILTER (WHERE e.type = 'add_to_cart'), 0) AS added_units
      FROM storefront_event e
      WHERE ${w.sql} AND e.product_handle IS NOT NULL
        AND e.type IN ('product_view', 'add_to_cart')
      GROUP BY e.product_handle
      ORDER BY views DESC
      LIMIT 500`,
      w.bindings
    ),
    pg.raw(
      `SELECT li.product_handle AS handle,
        max(li.product_title) AS title,
        count(DISTINCT o.id) AS orders,
        coalesce(sum(oi.quantity), 0) AS units,
        coalesce(sum(oi.quantity * coalesce(oi.unit_price, li.unit_price)), 0) AS revenue
      FROM ${orderFrom()}
        JOIN order_item oi ON oi.order_id = o.id AND oi.version = o.version AND oi.deleted_at IS NULL
        JOIN order_line_item li ON li.id = oi.item_id
      WHERE ${o.sql} AND li.product_handle IS NOT NULL
      GROUP BY li.product_handle
      LIMIT 500`,
      o.bindings
    ),
  ])

  type Row = {
    handle: string
    title: string
    views: number
    viewers: number
    add_sessions: number
    added_units: number
    orders: number
    units: number
    revenue: number
    view_to_cart: number
  }
  const map = new Map<string, Row>()
  const get = (handle: string, title: unknown) => {
    let row = map.get(handle)
    if (!row) {
      row = {
        handle,
        title: typeof title === "string" && title ? title : handle,
        views: 0,
        viewers: 0,
        add_sessions: 0,
        added_units: 0,
        orders: 0,
        units: 0,
        revenue: 0,
        view_to_cart: 0,
      }
      map.set(handle, row)
    }
    return row
  }
  for (const r of ev) {
    const row = get(String(r.handle), r.title)
    row.views = num(r.views)
    row.viewers = num(r.viewers)
    row.add_sessions = num(r.add_sessions)
    row.added_units = num(r.added_units)
  }
  for (const r of sold) {
    const row = get(String(r.handle), r.title)
    if (typeof r.title === "string" && r.title) {
      row.title = r.title
    }
    row.orders = num(r.orders)
    row.units = num(r.units)
    row.revenue = num(r.revenue)
  }
  const rows = Array.from(map.values()).map((row) => ({
    ...row,
    title: stripStoreName(row.title),
    view_to_cart: row.viewers ? Math.min(row.add_sessions / row.viewers, 1) : 0,
  }))
  rows.sort((a, b) => b.revenue - a.revenue || b.views - a.views)
  return rows.slice(0, limit)
}

export async function topPages(pg: Knex, range: InsightRange, ef: EventFilters) {
  const w = eventWhere(range, ef)
  const { rows } = await pg.raw(
    `SELECT split_part(e.path, chr(63), 1) AS path,
      count(*) AS views,
      count(DISTINCT e.visitor_id) AS visitors,
      count(DISTINCT e.session_id) AS sessions
    FROM storefront_event e
    WHERE ${w.sql} AND e.type IN ${VIEW_TYPES} AND e.path IS NOT NULL
    GROUP BY 1 ORDER BY views DESC LIMIT 100`,
    w.bindings
  )
  return rows.map((r) => ({
    path: String(r.path),
    views: num(r.views),
    visitors: num(r.visitors),
    sessions: num(r.sessions),
  }))
}

export async function searches(pg: Knex, range: InsightRange, ef: EventFilters) {
  const w = eventWhere(range, ef)
  const { rows } = await pg.raw(
    `SELECT lower(trim(e.metadata->>'query')) AS query,
      count(*) AS searches,
      count(DISTINCT e.session_id) AS sessions,
      min(nullif(e.metadata->>'results', '')::numeric) AS min_results,
      max(nullif(e.metadata->>'results', '')::numeric) AS results
    FROM storefront_event e
    WHERE ${w.sql} AND e.type = 'search' AND coalesce(e.metadata->>'query', '') <> ''
    GROUP BY 1 ORDER BY searches DESC LIMIT 100`,
    w.bindings
  )
  return rows.map((r) => ({
    query: String(r.query),
    searches: num(r.searches),
    sessions: num(r.sessions),
    results: r.results === null || r.results === undefined ? null : num(r.results),
  }))
}

/** Sessions, visitors and tracked conversions grouped by one session column. */
export async function breakdown(
  pg: Knex,
  range: InsightRange,
  ef: EventFilters,
  column: "source" | "device" | "locale" | "country" | "campaign",
  fallback: string
) {
  const w = eventWhere(range, ef)
  const { rows } = await pg.raw(
    `SELECT coalesce(nullif(e.${column}, ''), ?) AS key,
      count(DISTINCT e.session_id) AS sessions,
      count(DISTINCT e.visitor_id) AS visitors,
      count(DISTINCT e.session_id) FILTER (WHERE e.type = 'add_to_cart') AS cart_sessions,
      count(DISTINCT coalesce(e.order_id, e.session_id)) FILTER (WHERE e.type = 'checkout_completed') AS conversions
    FROM storefront_event e WHERE ${w.sql}
    GROUP BY 1 ORDER BY sessions DESC LIMIT 50`,
    [fallback, ...w.bindings]
  )
  return rows.map((r) => {
    const sessions = num(r.sessions)
    const conversions = num(r.conversions)
    return {
      key: String(r.key),
      sessions,
      visitors: num(r.visitors),
      cart_sessions: num(r.cart_sessions),
      conversions,
      conversion_rate: sessions ? Math.min(conversions / sessions, 1) : 0,
    }
  })
}

export async function orderBreakdown(
  pg: Knex,
  range: InsightRange,
  of: OrderFilters,
  by: "payment" | "city"
) {
  const o = orderWhere(range, of)
  const key = by === "payment" ? PAYMENT_SQL : CITY_SQL
  const { rows } = await pg.raw(
    `SELECT ${key} AS key, count(*) AS orders, coalesce(sum(${REVENUE_SQL}), 0) AS revenue
    FROM ${orderFrom()} WHERE ${o.sql}
    GROUP BY 1 ORDER BY revenue DESC LIMIT 50`,
    o.bindings
  )
  return rows.map((r) => {
    const orders = num(r.orders)
    const revenue = num(r.revenue)
    return { key: String(r.key), orders, revenue, aov: orders ? revenue / orders : 0 }
  })
}

export async function hourly(pg: Knex, range: InsightRange, ef: EventFilters, of: OrderFilters) {
  const w = eventWhere(range, ef)
  const o = orderWhere(range, of)
  const [{ rows: ev }, { rows: ord }] = await Promise.all([
    pg.raw(
      `SELECT extract(hour FROM e.created_at AT TIME ZONE '${storeTimezone()}')::int AS hour,
        count(DISTINCT e.session_id) AS sessions
      FROM storefront_event e WHERE ${w.sql} GROUP BY 1`,
      w.bindings
    ),
    pg.raw(
      `SELECT extract(hour FROM o.created_at AT TIME ZONE '${storeTimezone()}')::int AS hour,
        count(*) AS orders
      FROM ${orderFrom()} WHERE ${o.sql} GROUP BY 1`,
      o.bindings
    ),
  ])
  const sessions = new Map(ev.map((r) => [num(r.hour), num(r.sessions)]))
  const orders = new Map(ord.map((r) => [num(r.hour), num(r.orders)]))
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    sessions: sessions.get(hour) || 0,
    orders: orders.get(hour) || 0,
  }))
}

export async function errorGroups(pg: Knex, range: InsightRange, ef: EventFilters) {
  const w = eventWhere(range, ef)
  const { rows } = await pg.raw(
    `SELECT left(coalesce(e.message, '(no message)'), 200) AS message,
      count(*) AS count,
      count(DISTINCT e.session_id) AS sessions,
      max(e.created_at) AS last_seen,
      mode() WITHIN GROUP (ORDER BY split_part(e.path, chr(63), 1)) AS top_path
    FROM storefront_event e WHERE ${w.sql} AND e.type = 'error'
    GROUP BY 1 ORDER BY count DESC LIMIT 50`,
    w.bindings
  )
  return rows.map((r) => ({
    message: String(r.message),
    count: num(r.count),
    sessions: num(r.sessions),
    last_seen: r.last_seen ? new Date(String(r.last_seen)).toISOString() : null,
    top_path: r.top_path ? String(r.top_path) : null,
  }))
}

/** Distinct values seen in the range, for filter dropdowns. */
export async function filterOptions(pg: Knex, range: InsightRange) {
  const w = eventWhere(range, {})
  const o = orderWhere(range, {})
  const [{ rows: sources }, { rows: countries }, { rows: payments }, { rows: cities }] =
    await Promise.all([
      pg.raw(
        `SELECT coalesce(nullif(e.source, ''), 'direct') AS v, count(DISTINCT e.session_id) AS n
        FROM storefront_event e WHERE ${w.sql} GROUP BY 1 ORDER BY n DESC LIMIT 50`,
        w.bindings
      ),
      pg.raw(
        `SELECT e.country AS v, count(DISTINCT e.session_id) AS n
        FROM storefront_event e WHERE ${w.sql} AND e.country IS NOT NULL GROUP BY 1 ORDER BY n DESC LIMIT 50`,
        w.bindings
      ),
      pg.raw(
        `SELECT ${PAYMENT_SQL} AS v, count(*) AS n FROM ${orderFrom()} WHERE ${o.sql} GROUP BY 1 ORDER BY n DESC`,
        o.bindings
      ),
      pg.raw(
        `SELECT ${CITY_SQL} AS v, count(*) AS n FROM ${orderFrom()} WHERE ${o.sql} GROUP BY 1 ORDER BY n DESC LIMIT 100`,
        o.bindings
      ),
    ])
  const values = (rows: Record<string, unknown>[]) =>
    rows.map((r) => String(r.v)).filter(Boolean)
  return {
    sources: values(sources),
    countries: values(countries),
    payments: values(payments),
    cities: values(cities),
  }
}
