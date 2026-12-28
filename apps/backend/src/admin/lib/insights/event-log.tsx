import { Badge, Button, Text } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import { Empty } from "./components"
import { downloadCsv, fmtWhen, toCsv } from "./format"

type InsightEvent = {
  id: string
  visitor_id: string
  session_id: string
  type: string
  path: string | null
  title: string | null
  product_handle: string | null
  quantity: number | null
  order_id: string | null
  message: string | null
  metadata?: Record<string, unknown> | null
  source?: string | null
  device?: string | null
  locale?: string | null
  country?: string | null
  created_at: string
}

type LogResponse = {
  events: InsightEvent[]
  count: number
  limit: number
  offset: number
}

const EVENT_TYPES = [
  "page_view",
  "product_view",
  "add_to_cart",
  "remove_from_cart",
  "checkout_started",
  "checkout_completed",
  "search",
  "promo_applied",
  "promo_rejected",
  "error",
  "visitor_new",
]

const TYPE_COLOR: Record<string, "green" | "red" | "blue" | "orange" | "grey" | "purple"> = {
  checkout_completed: "green",
  add_to_cart: "blue",
  checkout_started: "purple",
  error: "red",
  promo_rejected: "orange",
}

function detail(event: InsightEvent) {
  if (event.message) return event.message
  const meta = event.metadata || {}
  if (typeof meta.query === "string") {
    return `“\u2068${meta.query}\u2069”${typeof meta.results === "number" ? ` · ${meta.results} results` : ""}`
  }
  if (event.order_id) return `Order ${event.order_id}`
  if (event.product_handle) {
    return `${event.product_handle}${event.quantity ? ` × ${event.quantity}` : ""}`
  }
  if (typeof meta.code === "string") return meta.code
  return event.title || ""
}

const inputClass =
  "h-8 rounded-md border border-ui-border-base bg-ui-bg-field px-2 text-xs text-ui-fg-base outline-none focus:border-ui-border-interactive"

export const EventLog = ({
  from,
  to,
  baseFilters,
}: {
  from: string
  to: string
  baseFilters: Record<string, string>
}) => {
  const [type, setType] = useState("")
  const [q, setQ] = useState("")
  const [visitorId, setVisitorId] = useState("")
  const [sessionId, setSessionId] = useState("")
  const [order, setOrder] = useState<"desc" | "asc">("desc")
  const [offset, setOffset] = useState(0)
  const [data, setData] = useState<LogResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const limit = 50

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    const params = new URLSearchParams({ from, to, order, limit: String(limit), offset: String(offset) })
    for (const key of ["device", "locale", "source"]) {
      if (baseFilters[key]) params.set(key, baseFilters[key])
    }
    if (type) params.set("type", type)
    if (q.trim()) params.set("q", q.trim())
    if (visitorId) params.set("visitor_id", visitorId)
    if (sessionId) params.set("session_id", sessionId)
    try {
      const response = await fetch(`/admin/insights?${params}`, { credentials: "include" })
      const body = (await response.json().catch(() => ({}))) as LogResponse & { message?: string }
      if (!response.ok) throw new Error(body.message || "Could not load events")
      setData(body)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events")
    } finally {
      setLoading(false)
    }
  }, [from, to, order, offset, type, q, visitorId, sessionId, baseFilters])

  useEffect(() => {
    const timer = setTimeout(() => void load(), q ? 300 : 0)
    return () => clearTimeout(timer)
  }, [load, q])

  const events = data?.events || []
  const count = data?.count || 0

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <select
          className={inputClass}
          value={type}
          onChange={(e) => {
            setType(e.target.value)
            setOffset(0)
          }}
        >
          <option value="">All event types</option>
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <input
          className={`${inputClass} w-56`}
          placeholder="Search path, product, message, order…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOffset(0)
          }}
        />
        <select className={inputClass} value={order} onChange={(e) => setOrder(e.target.value as "asc" | "desc")}>
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first</option>
        </select>
        {visitorId || sessionId ? (
          <Button
            size="small"
            variant="secondary"
            onClick={() => {
              setVisitorId("")
              setSessionId("")
              setOffset(0)
            }}
          >
            Clear {visitorId ? "visitor" : "session"} filter
          </Button>
        ) : null}
        <Button size="small" variant="secondary" onClick={() => void load()} isLoading={loading}>
          Refresh
        </Button>
        <Button
          size="small"
          variant="transparent"
          onClick={() =>
            downloadCsv(
              `insights-events-${from}-${to}.csv`,
              toCsv(
                events.map((e) => ({ ...e, detail: detail(e) })),
                [
                  { key: "created_at", label: "Time (UTC)" },
                  { key: "type", label: "Type" },
                  { key: "path", label: "Path" },
                  { key: "detail", label: "Detail" },
                  { key: "source", label: "Source" },
                  { key: "device", label: "Device" },
                  { key: "locale", label: "Language" },
                  { key: "country", label: "Country" },
                  { key: "visitor_id", label: "Visitor" },
                  { key: "session_id", label: "Session" },
                ]
              )
            )
          }
        >
          Export page as CSV
        </Button>
      </div>
      {visitorId || sessionId ? (
        <Text size="xsmall" className="text-ui-fg-subtle">
          Showing the journey of {visitorId ? `visitor ${visitorId}` : `session ${sessionId}`}.
        </Text>
      ) : null}
      {error ? <Text className="text-ui-fg-error">{error}</Text> : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-ui-border-base text-left text-ui-fg-subtle">
              <th className="px-2 py-2 font-medium">Time</th>
              <th className="px-2 py-2 font-medium">Event</th>
              <th className="px-2 py-2 font-medium">Page</th>
              <th className="px-2 py-2 font-medium">Detail</th>
              <th className="px-2 py-2 font-medium">Context</th>
              <th className="px-2 py-2 font-medium">Visitor / session</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id} className="border-b border-ui-border-base align-top last:border-0">
                <td className="whitespace-nowrap px-2 py-2 tabular-nums text-ui-fg-subtle">{fmtWhen(event.created_at)}</td>
                <td className="px-2 py-2">
                  <Badge size="2xsmall" color={TYPE_COLOR[event.type] || "grey"}>
                    {event.type.replace(/_/g, " ")}
                  </Badge>
                </td>
                <td className="max-w-[220px] break-all px-2 py-2 text-ui-fg-base">{event.path || "—"}</td>
                <td className="max-w-[260px] break-words px-2 py-2 text-ui-fg-base">{detail(event) || "—"}</td>
                <td className="whitespace-nowrap px-2 py-2 text-ui-fg-subtle">
                  {[event.source, event.device, event.locale, event.country].filter(Boolean).join(" · ") || "—"}
                </td>
                <td className="px-2 py-2">
                  <button
                    className="block font-mono text-[11px] text-ui-fg-interactive hover:underline"
                    onClick={() => {
                      setVisitorId(event.visitor_id)
                      setSessionId("")
                      setOffset(0)
                      setOrder("asc")
                    }}
                    title="Show this visitor's journey"
                  >
                    {event.visitor_id.slice(0, 12)}…
                  </button>
                  <button
                    className="block font-mono text-[11px] text-ui-fg-subtle hover:underline"
                    onClick={() => {
                      setSessionId(event.session_id)
                      setVisitorId("")
                      setOffset(0)
                      setOrder("asc")
                    }}
                    title="Show this session"
                  >
                    {event.session_id.slice(0, 12)}…
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!events.length && !loading ? <Empty text="No events match these filters." /> : null}
      </div>
      <div className="flex items-center justify-between">
        <Text size="xsmall" className="text-ui-fg-subtle">
          {count ? `${offset + 1}–${Math.min(offset + limit, count)} of ${count.toLocaleString("en-US")}` : "0 events"}
        </Text>
        <div className="flex gap-2">
          <Button size="small" variant="secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>
            Previous
          </Button>
          <Button size="small" variant="secondary" disabled={offset + limit >= count} onClick={() => setOffset(offset + limit)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
