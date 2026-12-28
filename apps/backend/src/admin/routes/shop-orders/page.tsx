import { withStore } from "../../lib/store-context"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ShoppingCart } from "@medusajs/icons"
import { Button, Checkbox, Input, Select, Text, toast, usePrompt } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import {
  api,
  Card,
  ensureOrdersStyle,
  fmtDate,
  fmtMoney,
  NEXT_STATUSES,
  paymentLabel,
  StatusBadge,
  STATUS_ACTIONS,
  STATUS_AMOUNT_LABEL,
  STATUS_LABEL,
  STATUS_ORDER,
  type OrderStatus,
} from "../../lib/orders/shared"

type OrderRow = {
  id: string
  display_id: number
  created_at: string
  email: string | null
  status: OrderStatus
  payment_method: string
  total: number
  customer_name: string | null
  phone: string | null
  city: string | null
  items: number
  tracking_number: string | null
}

type ListResponse = {
  orders: OrderRow[]
  count: number
  summary: Record<OrderStatus, { orders: number; amount: number }>
}

const PAGE_SIZE = 25

type BulkStatus = Exclude<OrderStatus, "new">
const BULK_STATUSES: BulkStatus[] = ["shipped", "delivered", "cancelled"]

type BulkResponse = {
  results: { id: string; ok: boolean; status?: OrderStatus; warnings?: string[]; error?: string }[]
  updated: number
  failed: number
}

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "total_desc", label: "Highest total" },
  { value: "total_asc", label: "Lowest total" },
]

function useDebounced<T>(value: T, ms = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), ms)
    return () => window.clearTimeout(id)
  }, [value, ms])
  return debounced
}

const ShopOrdersPage = () => {
  ensureOrdersStyle()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const status = (params.get("status") || "") as OrderStatus | ""
  const payment = params.get("payment") || ""
  const sort = params.get("sort") || "newest"
  const page = Math.max(0, Number(params.get("page") || 0))
  const [search, setSearch] = useState(params.get("q") || "")
  const q = useDebounced(search)

  const [data, setData] = useState<ListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const prompt = usePrompt()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState<BulkStatus | null>(null)

  const update = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params)
      for (const [key, value] of Object.entries(patch)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      if (!("page" in patch)) next.delete("page")
      setParams(next, { replace: true })
    },
    [params, setParams]
  )

  useEffect(() => {
    if ((params.get("q") || "") !== q) update({ q: q || null })
  }, [q])

  const query = useMemo(() => {
    const p = new URLSearchParams({ sort, limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE) })
    if (status) p.set("status", status)
    if (payment) p.set("payment", payment)
    if (params.get("q")) p.set("q", params.get("q") as string)
    return p.toString()
  }, [status, payment, sort, page, params])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await api<ListResponse>(`/admin/shop-orders?${query}`))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load orders")
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => {
    void load()
  }, [load])

  // A new page or filter starts with nothing selected.
  useEffect(() => {
    setSelected(new Set())
  }, [query])

  const rows = data?.orders || []
  const selectedRows = rows.filter((o) => selected.has(o.id))
  const allSelected = rows.length > 0 && selectedRows.length === rows.length
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(rows.map((o) => o.id)))

  const bulkUpdate = async (next: BulkStatus) => {
    const eligible = selectedRows.filter((o) => NEXT_STATUSES[o.status].includes(next))
    const skipped = selectedRows.length - eligible.length
    if (!eligible.length) return
    const action = STATUS_ACTIONS[next]
    const ok = await prompt({
      title: `${action.label}: ${eligible.length} order${eligible.length === 1 ? "" : "s"}?`,
      description: [
        action.confirm,
        skipped
          ? `${skipped} selected order${skipped === 1 ? " is" : "s are"} already ${
              STATUS_LABEL[next].toLowerCase()
            } or can't be changed, and will be left as ${skipped === 1 ? "it is" : "they are"}.`
          : "",
      ]
        .filter(Boolean)
        .join(" "),
      confirmText: next === "cancelled" ? "Cancel orders" : action.label,
      cancelText: "Go back",
      variant: next === "cancelled" ? "danger" : "confirmation",
    })
    if (!ok) return
    setBulkBusy(next)
    try {
      const result = await api<BulkResponse>("/admin/shop-orders/bulk-status", {
        method: "POST",
        body: JSON.stringify({ ids: eligible.map((o) => o.id), status: next }),
      })
      if (result.updated) {
        toast.success(
          `${result.updated} order${result.updated === 1 ? "" : "s"} marked ${STATUS_LABEL[next].toLowerCase()}`
        )
      }
      const byId = new Map(rows.map((o) => [o.id, o.display_id]))
      for (const r of result.results) {
        const label = `#${byId.get(r.id) ?? r.id}`
        if (!r.ok) toast.error(`${label}: ${r.error || "could not be updated"}`, { duration: 15000 })
        r.warnings?.forEach((w) => toast.warning(`${label}: ${w}`, { duration: 15000 }))
      }
      setSelected(new Set(result.results.filter((r) => !r.ok).map((r) => r.id)))
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update the orders")
    } finally {
      setBulkBusy(null)
    }
  }

  const summary = data?.summary
  const activeAmount = summary
    ? summary.new.amount + summary.shipped.amount + summary.delivered.amount
    : 0
  const activeOrders = summary
    ? summary.new.orders + summary.shipped.orders + summary.delivered.orders
    : 0
  const pages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1

  return (
    <div className="flex flex-col gap-y-3">
      <Card>
        <div className="flex flex-col gap-1 px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h1 className="h1-core text-ui-fg-base">Orders</h1>
            <Button size="small" variant="secondary" onClick={() => void load()} isLoading={loading}>
              Refresh
            </Button>
          </div>
          <Text size="small" className="text-ui-fg-subtle">
            {summary
              ? `${activeOrders.toLocaleString()} orders worth ${fmtMoney(activeAmount)}, not counting cancelled.`
              : "Loading…"}
          </Text>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATUS_ORDER.map((s) => {
          const active = status === s
          return (
            <button
              key={s}
              type="button"
              onClick={() => update({ status: active ? null : s })}
              className={`store-accent-${s} bg-ui-bg-base shadow-elevation-card-rest rounded-lg px-4 py-3 text-left transition-shadow hover:shadow-elevation-card-hover ${
                active ? "ring-2 ring-ui-border-interactive" : ""
              }`}
              aria-pressed={active}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <StatusBadge status={s} />
                <span className="txt-compact-small text-ui-fg-muted whitespace-nowrap">
                  {`${(summary?.[s].orders ?? 0).toLocaleString()} orders`}
                </span>
              </div>
              <div className="mt-2 txt-compact-xlarge-plus text-ui-fg-base">
                {fmtMoney(summary?.[s].amount ?? 0)}
              </div>
              <div className="txt-compact-small text-ui-fg-subtle">{STATUS_AMOUNT_LABEL[s]}</div>
            </button>
          )
        })}
      </div>

      <Card>
        <div className="flex flex-col gap-2 border-b border-ui-border-base px-4 py-3 sm:flex-row sm:items-center sm:px-6">
          <div className="flex-1">
            <Input
              type="search"
              size="small"
              placeholder="Search order #, name, phone, email or city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:flex">
            <Select size="small" value={status || "all"} onValueChange={(v) => update({ status: v === "all" ? null : v })}>
              <Select.Trigger className="sm:w-36 whitespace-nowrap [&>span]:truncate"><Select.Value /></Select.Trigger>
              <Select.Content>
                <Select.Item value="all">All statuses</Select.Item>
                {STATUS_ORDER.map((s) => (
                  <Select.Item key={s} value={s}>{STATUS_LABEL[s]}</Select.Item>
                ))}
              </Select.Content>
            </Select>
            <Select size="small" value={payment || "all"} onValueChange={(v) => update({ payment: v === "all" ? null : v })}>
              <Select.Trigger className="sm:w-40 whitespace-nowrap [&>span]:truncate"><Select.Value /></Select.Trigger>
              <Select.Content>
                <Select.Item value="all">Any payment</Select.Item>
                <Select.Item value="cod">Cash on delivery</Select.Item>
                <Select.Item value="bank_transfer">Bank transfer</Select.Item>
              </Select.Content>
            </Select>
            <Select size="small" value={sort} onValueChange={(v) => update({ sort: v === "newest" ? null : v })}>
              <Select.Trigger className="sm:w-36 whitespace-nowrap [&>span]:truncate"><Select.Value /></Select.Trigger>
              <Select.Content>
                {SORTS.map((s) => (
                  <Select.Item key={s.value} value={s.value}>{s.label}</Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
        </div>

        {selectedRows.length > 0 ? (
          <div className="flex flex-col gap-2 border-b border-ui-border-base bg-ui-bg-subtle px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3">
              <Text size="small" weight="plus" className="text-ui-fg-base">
                {selectedRows.length} selected
              </Text>
              <button
                type="button"
                className="txt-compact-small text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
                onClick={() => setSelected(new Set())}
              >
                Clear
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:flex">
              {BULK_STATUSES.map((next) => {
                const count = selectedRows.filter((o) => NEXT_STATUSES[o.status].includes(next)).length
                return (
                  <Button
                    key={next}
                    size="small"
                    variant={next === "cancelled" ? "danger" : "secondary"}
                    disabled={!count || (bulkBusy !== null && bulkBusy !== next)}
                    isLoading={bulkBusy === next}
                    onClick={() => void bulkUpdate(next)}
                  >
                    {next === "cancelled" ? "Cancel" : STATUS_ACTIONS[next].label}
                    {count ? ` (${count})` : ""}
                  </Button>
                )
              })}
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="px-6 py-10 text-center text-ui-fg-error txt-compact-small">{error}</div>
        ) : data && data.orders.length === 0 ? (
          <div className="px-6 py-10 text-center text-ui-fg-subtle txt-compact-small">
            No orders match these filters.
          </div>
        ) : (
          <>
            {/* Phones: one card per order */}
            <ul className="divide-y divide-ui-border-base md:hidden">
              {rows.length > 0 ? (
                <li className="flex items-center gap-3 px-4 py-2 bg-ui-bg-subtle">
                  <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all orders on this page" />
                  <span className="txt-compact-small text-ui-fg-subtle">Select all on this page</span>
                </li>
              ) : null}
              {rows.map((o) => (
                <li key={o.id} className="flex items-center">
                  <label className="flex self-stretch items-center pl-4 pr-1">
                    <Checkbox
                      checked={selected.has(o.id)}
                      onCheckedChange={() => toggle(o.id)}
                      aria-label={`Select order #${o.display_id}`}
                    />
                  </label>
                  <Link to={`/shop-orders/${o.id}`} className="block flex-1 min-w-0 pl-2 pr-4 py-3 active:bg-ui-bg-base-pressed">
                    <div className="flex items-center justify-between gap-2">
                      <span className="txt-compact-medium-plus text-ui-fg-base">#{o.display_id}</span>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="txt-compact-small text-ui-fg-base truncate">
                        {o.customer_name || o.email || "Guest"}
                        {o.city ? ` · ${o.city}` : ""}
                      </span>
                      <span className="txt-compact-small-plus text-ui-fg-base">{fmtMoney(o.total)}</span>
                    </div>
                    <div className="mt-0.5 txt-compact-xsmall text-ui-fg-muted">
                      {fmtDate(o.created_at)} · {paymentLabel(o.payment_method)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Tablets and up: a compact table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full txt-compact-small">
                <thead>
                  <tr className="border-b border-ui-border-base text-left text-ui-fg-subtle">
                    <th className="w-10 pl-6 pr-0 py-2.5">
                      <Checkbox
                        checked={allSelected ? true : selectedRows.length ? "indeterminate" : false}
                        onCheckedChange={toggleAll}
                        aria-label="Select all orders on this page"
                      />
                    </th>
                    <th className="px-3 py-2.5 font-medium">Order</th>
                    <th className="px-3 py-2.5 font-medium">Date</th>
                    <th className="px-3 py-2.5 font-medium">Customer</th>
                    <th className="px-3 py-2.5 font-medium">City</th>
                    <th className="px-3 py-2.5 font-medium">Payment</th>
                    <th className="px-3 py-2.5 font-medium text-right">Total</th>
                    <th className="px-6 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => navigate(`/shop-orders/${o.id}`)}
                      className={`cursor-pointer border-b border-ui-border-base last:border-b-0 hover:bg-ui-bg-base-hover ${
                        selected.has(o.id) ? "bg-ui-bg-highlight" : ""
                      }`}
                    >
                      <td className="w-10 pl-6 pr-0 py-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selected.has(o.id)}
                          onCheckedChange={() => toggle(o.id)}
                          aria-label={`Select order #${o.display_id}`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          to={`/shop-orders/${o.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="txt-compact-small-plus text-ui-fg-base"
                        >
                          #{o.display_id}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-ui-fg-subtle whitespace-nowrap">{fmtDate(o.created_at)}</td>
                      <td className="px-3 py-3">
                        <div className="text-ui-fg-base">{o.customer_name || "Guest"}</div>
                        <div className="text-ui-fg-muted">{o.phone || o.email || ""}</div>
                      </td>
                      <td className="px-3 py-3 text-ui-fg-subtle">{o.city || "—"}</td>
                      <td className="px-3 py-3 text-ui-fg-subtle whitespace-nowrap">{paymentLabel(o.payment_method)}</td>
                      <td className="px-3 py-3 text-right text-ui-fg-base whitespace-nowrap">{fmtMoney(o.total)}</td>
                      <td className="px-6 py-3"><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-ui-border-base px-4 py-3 sm:px-6">
          <Text size="small" className="text-ui-fg-subtle">
            {data ? `${data.count.toLocaleString()} orders · page ${page + 1} of ${pages}` : ""}
          </Text>
          <div className="flex gap-2">
            <Button size="small" variant="secondary" disabled={page === 0} onClick={() => update({ page: String(page - 1) })}>
              Previous
            </Button>
            <Button size="small" variant="secondary" disabled={page + 1 >= pages} onClick={() => update({ page: String(page + 1) })}>
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Orders",
  icon: ShoppingCart,
  rank: 0,
})

const Page = withStore(ShopOrdersPage)

export default Page
