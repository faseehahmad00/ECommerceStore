import { storeCurrency } from "./store-profile"
import { orderStatusSql, type OrderStatus } from "./order-status"

type Knex = {
  raw: (sql: string, bindings?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
}

export type OrderListFilters = {
  status?: OrderStatus
  q?: string
  payment?: string
  from?: Date
  to?: Date
}

export type OrderListSort = "newest" | "oldest" | "total_desc" | "total_asc"

const STATUS_SQL = orderStatusSql("o")
const PAYMENT_SQL = `coalesce(nullif(o.metadata->>'payment_method', ''), 'cod')`
const TOTAL_SQL = `coalesce((s.totals->>'current_order_total')::numeric, 0)`

const FROM = `"order" o
  LEFT JOIN order_summary s ON s.order_id = o.id AND s.version = o.version AND s.deleted_at IS NULL
  LEFT JOIN order_address a ON a.id = o.shipping_address_id`

const SORTS: Record<OrderListSort, string> = {
  newest: "o.created_at DESC",
  oldest: "o.created_at ASC",
  total_desc: `${TOTAL_SQL} DESC, o.created_at DESC`,
  total_asc: `${TOTAL_SQL} ASC, o.created_at DESC`,
}

function num(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Everything but the status filter, so the summary shows every status. */
function baseWhere(filters: OrderListFilters) {
  const clauses = ["o.deleted_at IS NULL", "o.is_draft_order = false"]
  const bindings: unknown[] = []
  if (filters.from) {
    clauses.push("o.created_at >= ?")
    bindings.push(filters.from)
  }
  if (filters.to) {
    clauses.push("o.created_at <= ?")
    bindings.push(filters.to)
  }
  if (filters.payment) {
    clauses.push(`${PAYMENT_SQL} = ?`)
    bindings.push(filters.payment)
  }
  const q = filters.q?.trim()
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
    const digits = q.replace(/\D/g, "")
    const parts = [
      "o.email ILIKE ?",
      "concat_ws(' ', a.first_name, a.last_name) ILIKE ?",
      "a.city ILIKE ?",
      "o.id = ?",
    ]
    bindings.push(like, like, like, q)
    // Order numbers and phones only when the search is mostly digits, so
    // "Flat 2B" does not match every phone containing a 2.
    if (digits.length >= 1 && digits.length >= q.replace(/[\s+()-]/g, "").length - 1) {
      parts.push("o.display_id::text = ?", "regexp_replace(coalesce(a.phone, ''), '[^0-9]', '', 'g') LIKE ?")
      bindings.push(digits.replace(/^0+/, "") || digits, `%${digits.slice(-10)}%`)
    }
    clauses.push(`(${parts.join(" OR ")})`)
  }
  return { sql: clauses.join(" AND "), bindings }
}

export async function listOrders(
  pg: Knex,
  filters: OrderListFilters,
  { sort = "newest", limit = 25, offset = 0 }: { sort?: OrderListSort; limit?: number; offset?: number }
) {
  const base = baseWhere(filters)
  const where = filters.status ? `${base.sql} AND ${STATUS_SQL} = ?` : base.sql
  const bindings = filters.status ? [...base.bindings, filters.status] : base.bindings

  const [{ rows }, { rows: countRows }, { rows: summaryRows }] = await Promise.all([
    pg.raw(
      `SELECT o.id, o.display_id, o.created_at, o.email, o.currency_code,
        ${STATUS_SQL} AS status,
        ${PAYMENT_SQL} AS payment_method,
        ${TOTAL_SQL} AS total,
        a.first_name, a.last_name, a.phone, a.city,
        (SELECT coalesce(sum(oi.quantity), 0) FROM order_item oi
          WHERE oi.order_id = o.id AND oi.version = o.version AND oi.deleted_at IS NULL) AS items,
        (SELECT p.tracking_number FROM postex_shipment p
          WHERE p.order_id = o.id AND p.deleted_at IS NULL AND p.canceled_at IS NULL
          ORDER BY p.assigned_at DESC LIMIT 1) AS tracking_number
      FROM ${FROM}
      WHERE ${where}
      ORDER BY ${SORTS[sort] || SORTS.newest}
      LIMIT ${Math.min(Math.max(1, Math.floor(limit) || 25), 100)} OFFSET ${Math.min(Math.max(0, Math.floor(offset) || 0), 1_000_000)}`,
      bindings
    ),
    pg.raw(`SELECT count(*) AS count FROM ${FROM} WHERE ${where}`, bindings),
    pg.raw(
      `SELECT ${STATUS_SQL} AS status, count(*) AS orders, coalesce(sum(${TOTAL_SQL}), 0) AS amount
      FROM ${FROM} WHERE ${base.sql} GROUP BY 1`,
      base.bindings
    ),
  ])

  const summary: Record<OrderStatus, { orders: number; amount: number }> = {
    new: { orders: 0, amount: 0 },
    shipped: { orders: 0, amount: 0 },
    delivered: { orders: 0, amount: 0 },
    cancelled: { orders: 0, amount: 0 },
  }
  for (const row of summaryRows) {
    const key = row.status as OrderStatus
    if (summary[key]) {
      summary[key] = { orders: num(row.orders), amount: num(row.amount) }
    }
  }

  return {
    orders: rows.map((row) => ({
      id: String(row.id),
      display_id: num(row.display_id),
      created_at: row.created_at,
      email: row.email ?? null,
      currency_code: row.currency_code ?? storeCurrency(),
      status: row.status as OrderStatus,
      payment_method: String(row.payment_method),
      total: num(row.total),
      customer_name: [row.first_name, row.last_name].filter(Boolean).join(" ") || null,
      phone: row.phone ?? null,
      city: row.city ?? null,
      items: num(row.items),
      tracking_number: row.tracking_number ?? null,
    })),
    count: num(countRows[0]?.count),
    summary,
  }
}
