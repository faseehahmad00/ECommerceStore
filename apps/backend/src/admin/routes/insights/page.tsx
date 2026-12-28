import { storeTimezone, withStore } from "../../lib/store-context"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChartBar } from "@medusajs/icons"
import { Button, Heading, Text } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  ColumnChart,
  DataTable,
  Empty,
  Funnel,
  KpiCard,
  Legend,
  Panel,
  SERIES,
  ShareChart,
  TrendChart,
  withPrevious,
  type Column,
} from "../../lib/insights/components"
import { EventLog } from "../../lib/insights/event-log"
import {
  PREVIOUS_COLOR,
  fmtMoneyCompact,
  fmtDec,
  fmtInt,
  fmtPct,
  fmtMoney,
  fmtWhen,
  storeToday,
  monthStart,
  previousMonthRange,
  shiftDay,
} from "../../lib/insights/format"

type Kpis = {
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

type SeriesPoint = {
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

type ProductRow = {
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

type BreakdownRow = {
  key: string
  sessions: number
  visitors: number
  cart_sessions: number
  conversions: number
  conversion_rate: number
}

type OrderRow = { key: string; orders: number; revenue: number; aov: number }

type Overview = {
  range: { from: string; to: string; days: number }
  previous: { from: string; to: string }
  granularity: "day" | "week" | "month"
  kpis: Kpis
  previous_kpis: Kpis
  series: SeriesPoint[]
  previous_series: SeriesPoint[]
  funnel: Array<{ step: string; value: number }>
  products: ProductRow[]
  pages: Array<{ path: string; views: number; visitors: number; sessions: number }>
  searches: Array<{ query: string; searches: number; sessions: number; results: number | null }>
  sources: BreakdownRow[]
  campaigns: BreakdownRow[]
  devices: BreakdownRow[]
  locales: BreakdownRow[]
  countries: BreakdownRow[]
  payments: OrderRow[]
  cities: OrderRow[]
  hourly: Array<{ hour: number; sessions: number; orders: number }>
  errors: Array<{ message: string; count: number; sessions: number; last_seen: string | null; top_path: string | null }>
  options: { sources: string[]; countries: string[]; payments: string[]; cities: string[] }
}

type Filters = {
  device: string
  locale: string
  source: string
  country: string
  payment: string
  city: string
}

const EMPTY_FILTERS: Filters = { device: "", locale: "", source: "", country: "", payment: "", city: "" }

const PRESETS: Array<{ id: string; label: string }> = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "this_month", label: "This month" },
  { id: "last_month", label: "Last month" },
  { id: "365d", label: "12 months" },
]

function presetRange(id: string): { from: string; to: string } {
  const today = storeToday()
  switch (id) {
    case "today":
      return { from: today, to: today }
    case "yesterday": {
      const y = shiftDay(today, -1)
      return { from: y, to: y }
    }
    case "7d":
      return { from: shiftDay(today, -6), to: today }
    case "90d":
      return { from: shiftDay(today, -89), to: today }
    case "this_month":
      return { from: monthStart(today), to: today }
    case "last_month":
      return previousMonthRange(today)
    case "365d":
      return { from: shiftDay(today, -364), to: today }
    case "30d":
    default:
      return { from: shiftDay(today, -29), to: today }
  }
}

const PAYMENT_LABELS: Record<string, string> = {
  cod: "Cash on Delivery",
  bank_transfer: "Bank transfer",
}
const LOCALE_LABELS: Record<string, string> = { en: "English", ur: "Urdu" }

const METRICS: Array<{
  key: keyof SeriesPoint
  label: string
  format: (value: number) => string
  tooltip?: (value: number) => string
}> = [
  { key: "revenue", label: "Revenue", format: fmtMoneyCompact, tooltip: fmtMoney },
  { key: "orders", label: "Orders", format: fmtInt },
  { key: "visitors", label: "Visitors", format: fmtInt },
  { key: "sessions", label: "Sessions", format: fmtInt },
  { key: "pageviews", label: "Page views", format: fmtInt },
  { key: "cart_sessions", label: "Add-to-cart sessions", format: fmtInt },
  { key: "checkout_sessions", label: "Checkout sessions", format: fmtInt },
  { key: "errors", label: "Errors", format: fmtInt },
]

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "products", label: "Products" },
  { id: "traffic", label: "Traffic" },
  { id: "sales", label: "Sales" },
  { id: "searches", label: "Searches" },
  { id: "errors", label: "Errors" },
  { id: "events", label: "Live events" },
] as const

type TabId = (typeof TABS)[number]["id"]

const selectClass =
  "h-8 rounded-md border border-ui-border-base bg-ui-bg-field px-2 text-xs text-ui-fg-base outline-none focus:border-ui-border-interactive"

const FilterSelect = ({
  label,
  value,
  onChange,
  options,
  labels,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  labels?: Record<string, string>
}) => (
  <label className="flex flex-col gap-1">
    <span className="text-[11px] text-ui-fg-subtle">{label}</span>
    <select className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {labels?.[option] || option}
        </option>
      ))}
    </select>
  </label>
)

const breakdownColumns = (label: string, labels?: Record<string, string>): Column<BreakdownRow>[] => [
  { key: "key", label, format: (v) => <span className="capitalize">{labels?.[String(v)] || String(v)}</span> },
  { key: "sessions", label: "Sessions", align: "right", format: (v) => fmtInt(Number(v)) },
  { key: "visitors", label: "Visitors", align: "right", format: (v) => fmtInt(Number(v)) },
  { key: "cart_sessions", label: "Added to cart", align: "right", format: (v) => fmtInt(Number(v)) },
  { key: "conversions", label: "Tracked orders", align: "right", format: (v) => fmtInt(Number(v)) },
  { key: "conversion_rate", label: "Conversion", align: "right", format: (v) => fmtPct(Number(v)) },
]

const orderColumns = (label: string, labels?: Record<string, string>): Column<OrderRow>[] => [
  { key: "key", label, format: (v) => labels?.[String(v)] || String(v) },
  { key: "orders", label: "Orders", align: "right", format: (v) => fmtInt(Number(v)) },
  { key: "revenue", label: "Revenue", align: "right", format: (v) => fmtMoney(Number(v)) },
  { key: "aov", label: "Avg order", align: "right", format: (v) => fmtMoney(Number(v)) },
]

const InsightsPage = () => {
  const [preset, setPreset] = useState("30d")
  const [range, setRange] = useState(() => presetRange("30d"))
  const [granularity, setGranularity] = useState<"" | "day" | "week" | "month">("")
  const [compare, setCompare] = useState(true)
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [tab, setTab] = useState<TabId>("overview")
  const [metric, setMetric] = useState<keyof SeriesPoint>("revenue")
  const [hourMetric, setHourMetric] = useState<"sessions" | "orders">("sessions")
  const [data, setData] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [loadedAt, setLoadedAt] = useState<Date | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    const params = new URLSearchParams({ from: range.from, to: range.to })
    if (granularity) params.set("granularity", granularity)
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value)
    }
    try {
      const response = await fetch(`/admin/insights/overview?${params}`, { credentials: "include" })
      const body = (await response.json().catch(() => ({}))) as Overview & { message?: string }
      if (!response.ok) throw new Error(body.message || "Could not load insights")
      setData(body)
      setLoadedAt(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load insights")
    } finally {
      setLoading(false)
    }
  }, [range, granularity, filters])

  useEffect(() => {
    void load()
  }, [load])

  const setFilter = (key: keyof Filters) => (value: string) => setFilters((f) => ({ ...f, [key]: value }))
  const activeFilters = Object.values(filters).filter(Boolean).length

  const k = data?.kpis
  const p = data?.previous_kpis
  const gran = data?.granularity || "day"
  const metricDef = METRICS.find((m) => m.key === metric) || METRICS[0]
  const metricData = useMemo(
    () => (data ? withPrevious(data.series, data.previous_series, metric) : []),
    [data, metric]
  )

  const productColumns: Column<ProductRow>[] = [
    {
      key: "title",
      label: "Product",
      width: "32%",
      format: (_v, row) => (
        <a
          href={`/app/products?q=${encodeURIComponent(row.handle)}`}
          className="text-ui-fg-interactive hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {row.title}
        </a>
      ),
      csv: (row) => row.title,
    },
    { key: "views", label: "Views", align: "right", format: (v) => fmtInt(Number(v)) },
    { key: "viewers", label: "Viewers", align: "right", format: (v) => fmtInt(Number(v)) },
    { key: "add_sessions", label: "Added to cart", align: "right", format: (v) => fmtInt(Number(v)) },
    { key: "view_to_cart", label: "View → cart", align: "right", format: (v) => fmtPct(Number(v)) },
    { key: "orders", label: "Orders", align: "right", format: (v) => fmtInt(Number(v)) },
    { key: "units", label: "Units sold", align: "right", format: (v) => fmtInt(Number(v)) },
    { key: "revenue", label: "Item sales", align: "right", format: (v) => fmtMoney(Number(v)) },
  ]

  return (
    <div className="flex flex-col gap-4 pb-10">
      {/* Header and filters: one row above all charts */}
      <section className="flex flex-col gap-3 rounded-lg border border-ui-border-base bg-ui-bg-base p-4 shadow-elevation-card-rest">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Heading level="h1">Insights</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              {data ? `${data.range.from} → ${data.range.to}` : "Loading…"} · {storeTimezone()} time
              {loadedAt ? ` · updated ${loadedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}
            </Text>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-ui-fg-subtle">
              <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
              Compare with previous period
            </label>
            <Button size="small" variant="secondary" onClick={() => void load()} isLoading={loading}>
              Refresh
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {PRESETS.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setPreset(item.id)
                setRange(presetRange(item.id))
              }}
              className={`h-7 rounded-full border px-3 text-xs transition-colors ${
                preset === item.id
                  ? "border-ui-fg-base bg-ui-fg-base text-ui-bg-base"
                  : "border-ui-border-base text-ui-fg-subtle hover:text-ui-fg-base"
              }`}
            >
              {item.label}
            </button>
          ))}
          <span className="mx-1 text-ui-fg-muted">|</span>
          <input
            type="date"
            className={selectClass}
            value={range.from}
            max={range.to}
            onChange={(e) => {
              setPreset("custom")
              setRange((r) => ({ ...r, from: e.target.value || r.from }))
            }}
          />
          <span className="text-xs text-ui-fg-muted">to</span>
          <input
            type="date"
            className={selectClass}
            value={range.to}
            min={range.from}
            max={storeToday()}
            onChange={(e) => {
              setPreset("custom")
              setRange((r) => ({ ...r, to: e.target.value || r.to }))
            }}
          />
          <select
            className={`${selectClass} ml-1`}
            value={granularity}
            onChange={(e) => setGranularity(e.target.value as typeof granularity)}
            title="Chart grouping"
          >
            <option value="">Auto grouping</option>
            <option value="day">By day</option>
            <option value="week">By week</option>
            <option value="month">By month</option>
          </select>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <FilterSelect label="Device" value={filters.device} onChange={setFilter("device")} options={["mobile", "desktop", "tablet"]} />
          <FilterSelect label="Language" value={filters.locale} onChange={setFilter("locale")} options={["en", "ur"]} labels={LOCALE_LABELS} />
          <FilterSelect label="Source" value={filters.source} onChange={setFilter("source")} options={data?.options.sources || []} />
          <FilterSelect label="Country" value={filters.country} onChange={setFilter("country")} options={data?.options.countries || []} />
          <FilterSelect label="Payment" value={filters.payment} onChange={setFilter("payment")} options={data?.options.payments || []} labels={PAYMENT_LABELS} />
          <FilterSelect label="City" value={filters.city} onChange={setFilter("city")} options={data?.options.cities || []} />
          {activeFilters ? (
            <Button size="small" variant="transparent" onClick={() => setFilters(EMPTY_FILTERS)}>
              Clear filters ({activeFilters})
            </Button>
          ) : null}
        </div>
        {activeFilters ? (
          <Text size="xsmall" className="text-ui-fg-muted">
            Device, language, source and country filter visitor activity. Payment and city filter orders and revenue.
          </Text>
        ) : null}
      </section>

      {error ? (
        <div className="rounded-lg border border-ui-tag-red-border bg-ui-tag-red-bg p-3">
          <Text size="small" className="text-ui-tag-red-text">
            {error}
          </Text>
        </div>
      ) : null}

      <nav className="flex flex-wrap gap-1 border-b border-ui-border-base">
        {TABS.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
              tab === item.id
                ? "border-ui-fg-base font-medium text-ui-fg-base"
                : "border-transparent text-ui-fg-subtle hover:text-ui-fg-base"
            }`}
          >
            {item.label}
            {item.id === "errors" && k?.errors ? (
              <span className="ml-1.5 rounded-full bg-ui-tag-red-bg px-1.5 text-[11px] text-ui-tag-red-text">{fmtInt(k.errors)}</span>
            ) : null}
          </button>
        ))}
      </nav>

      <div className={loading && data ? "opacity-60 transition-opacity" : "transition-opacity"}>
        {!data && loading ? (
          <Text className="text-ui-fg-subtle">Loading insights…</Text>
        ) : null}

        {data && k && p && tab === "overview" ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <KpiCard label="Revenue" value={fmtMoney(k.revenue)} current={k.revenue} previous={p.revenue} showDelta={compare} hint="Order totals incl. shipping, canceled orders excluded" />
              <KpiCard label="Orders" value={fmtInt(k.orders)} current={k.orders} previous={p.orders} showDelta={compare} hint="Placed orders, canceled excluded" />
              <KpiCard label="Avg order value" value={fmtMoney(k.aov)} current={k.aov} previous={p.aov} showDelta={compare} />
              <KpiCard label="Conversion rate" value={fmtPct(k.conversion_rate, 2)} current={k.conversion_rate} previous={p.conversion_rate} showDelta={compare} hint="Orders ÷ sessions" />
              <KpiCard label="Visitors" value={fmtInt(k.visitors)} current={k.visitors} previous={p.visitors} showDelta={compare} hint="Unique browsers" />
              <KpiCard label="Sessions" value={fmtInt(k.sessions)} current={k.sessions} previous={p.sessions} showDelta={compare} />
              <KpiCard label="Bounce rate" value={fmtPct(k.bounce_rate)} current={k.bounce_rate} previous={p.bounce_rate} inverse showDelta={compare} hint="Sessions that viewed only one page" />
              <KpiCard label="Pages / session" value={fmtDec(k.pages_per_session)} current={k.pages_per_session} previous={p.pages_per_session} showDelta={compare} />
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              <KpiCard label="New visitors" value={fmtInt(k.new_visitors)} current={k.new_visitors} previous={p.new_visitors} showDelta={compare} />
              <KpiCard label="Customers" value={fmtInt(k.customers)} current={k.customers} previous={p.customers} showDelta={compare} hint="Distinct customers who ordered" />
              <KpiCard label="Added to cart" value={fmtInt(k.cart_sessions)} current={k.cart_sessions} previous={p.cart_sessions} showDelta={compare} hint="Sessions with an add to cart" />
              <KpiCard label="Searches" value={fmtInt(k.searches)} current={k.searches} previous={p.searches} showDelta={compare} />
              <KpiCard label="Canceled orders" value={fmtInt(k.canceled_orders)} current={k.canceled_orders} previous={p.canceled_orders} inverse showDelta={compare} />
              <KpiCard label="Storefront errors" value={fmtInt(k.errors)} current={k.errors} previous={p.errors} inverse showDelta={compare} />
            </div>

            <Panel
              title={`${metricDef.label} over time`}
              subtitle={compare ? `Dashed line: ${data.previous.from} → ${data.previous.to}` : undefined}
              actions={
                <div className="flex flex-wrap gap-1">
                  {METRICS.map((m) => (
                    <button
                      key={m.key}
                      onClick={() => setMetric(m.key)}
                      className={`h-7 rounded-md px-2 text-xs ${
                        metric === m.key ? "bg-ui-bg-component-hover font-medium text-ui-fg-base" : "text-ui-fg-subtle hover:text-ui-fg-base"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              }
            >
              <TrendChart
                data={metricData}
                series={[{ key: metric, label: metricDef.label, color: SERIES[0] }]}
                granularity={gran}
                compareKey={compare ? "prev" : undefined}
                formatter={metricDef.format}
                tooltipFormatter={metricDef.tooltip}
                height={280}
                area
              />
              {compare ? (
                <Legend
                  items={[
                    { label: `${metricDef.label} (this period)`, color: SERIES[0] },
                    { label: "Previous period", color: PREVIOUS_COLOR, dashed: true },
                  ]}
                />
              ) : null}
            </Panel>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <Panel title="Shopping funnel" subtitle="Tracked sessions reaching each step" className="xl:col-span-1">
                <Funnel steps={data.funnel} />
              </Panel>
              <Panel title="Traffic" subtitle="Unique visitors and sessions" className="xl:col-span-2">
                <TrendChart
                  data={data.series as unknown as Array<Record<string, unknown>>}
                  series={[
                    { key: "visitors", label: "Visitors", color: SERIES[0] },
                    { key: "sessions", label: "Sessions", color: SERIES[1] },
                    { key: "cart_sessions", label: "Add-to-cart sessions", color: SERIES[2] },
                  ]}
                  granularity={gran}
                  height={220}
                />
                <Legend
                  items={[
                    { label: "Visitors", color: SERIES[0] },
                    { label: "Sessions", color: SERIES[1] },
                    { label: "Add-to-cart sessions", color: SERIES[2] },
                  ]}
                />
              </Panel>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <Panel title="Revenue by payment method">
                <ShareChart rows={data.payments} valueKey="revenue" formatter={fmtMoneyCompact} labels={PAYMENT_LABELS} />
              </Panel>
              <Panel title="Sessions by device">
                <ShareChart rows={data.devices} valueKey="sessions" />
              </Panel>
              <Panel title="Sessions by source">
                <ShareChart rows={data.sources} valueKey="sessions" />
              </Panel>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Panel
                title="Busiest hours"
                subtitle={`${storeTimezone()} time`}
                actions={
                  <select className={selectClass} value={hourMetric} onChange={(e) => setHourMetric(e.target.value as "sessions" | "orders")}>
                    <option value="sessions">Sessions</option>
                    <option value="orders">Orders</option>
                  </select>
                }
              >
                <ColumnChart
                  data={data.hourly}
                  dataKey={hourMetric}
                  label={hourMetric === "orders" ? "Orders" : "Sessions"}
                  xKey="hour"
                  xFormatter={(h) => `${String(h).padStart(2, "0")}:00`}
                />
              </Panel>
              <Panel title="Top products" subtitle="By item sales, then views" actions={<Button size="small" variant="transparent" onClick={() => setTab("products")}>See all</Button>}>
                {data.products.length ? (
                  <ul className="flex flex-col divide-y divide-ui-border-base text-xs">
                    {data.products.slice(0, 7).map((row) => (
                      <li key={row.handle} className="flex items-center justify-between gap-3 py-2">
                        <span className="min-w-0 truncate text-ui-fg-base">{row.title}</span>
                        <span className="shrink-0 tabular-nums text-ui-fg-subtle">
                          {fmtInt(row.views)} views · {fmtInt(row.units)} sold ·{" "}
                          <span className="text-ui-fg-base">{fmtMoney(row.revenue)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty />
                )}
              </Panel>
            </div>
          </div>
        ) : null}

        {data && tab === "products" ? (
          <Panel title="Products" subtitle="Views and add-to-cart from visitor activity; orders, units and item sales from real orders">
            <DataTable rows={data.products} columns={productColumns} defaultSort="revenue" searchKeys={["title", "handle"]} csvName={`insights-products-${data.range.from}-${data.range.to}`} pageSize={25} />
          </Panel>
        ) : null}

        {data && tab === "traffic" ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel title="Sources" subtitle="Where sessions came from (UTM tag, else referring site)">
              <DataTable rows={data.sources} columns={breakdownColumns("Source")} defaultSort="sessions" searchKeys={["key"]} csvName="insights-sources" />
            </Panel>
            <Panel title="Campaigns" subtitle="utm_campaign">
              <DataTable rows={data.campaigns} columns={breakdownColumns("Campaign")} defaultSort="sessions" searchKeys={["key"]} csvName="insights-campaigns" />
            </Panel>
            <Panel title="Devices">
              <DataTable rows={data.devices} columns={breakdownColumns("Device")} defaultSort="sessions" csvName="insights-devices" />
            </Panel>
            <Panel title="Languages">
              <DataTable rows={data.locales} columns={breakdownColumns("Language", LOCALE_LABELS)} defaultSort="sessions" csvName="insights-languages" />
            </Panel>
            <Panel title="Countries">
              <DataTable rows={data.countries} columns={breakdownColumns("Country")} defaultSort="sessions" searchKeys={["key"]} csvName="insights-countries" />
            </Panel>
            <Panel title="Top pages">
              <DataTable
                rows={data.pages}
                columns={[
                  { key: "path", label: "Page", format: (v) => <span className="break-all">{String(v)}</span> },
                  { key: "views", label: "Views", align: "right", format: (v) => fmtInt(Number(v)) },
                  { key: "visitors", label: "Visitors", align: "right", format: (v) => fmtInt(Number(v)) },
                  { key: "sessions", label: "Sessions", align: "right", format: (v) => fmtInt(Number(v)) },
                ]}
                defaultSort="views"
                searchKeys={["path"]}
                csvName="insights-pages"
              />
            </Panel>
          </div>
        ) : null}

        {data && tab === "sales" ? (
          <div className="flex flex-col gap-4">
            <Panel title="Revenue over time" subtitle={compare ? `Dashed line: ${data.previous.from} → ${data.previous.to}` : undefined}>
              <TrendChart
                data={withPrevious(data.series, data.previous_series, "revenue")}
                series={[{ key: "revenue", label: "Revenue", color: SERIES[0] }]}
                granularity={gran}
                compareKey={compare ? "prev" : undefined}
                formatter={fmtMoneyCompact}
                tooltipFormatter={fmtMoney}
                area
              />
            </Panel>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Panel title="Payment methods">
                <DataTable rows={data.payments} columns={orderColumns("Payment", PAYMENT_LABELS)} defaultSort="revenue" csvName="insights-payments" />
              </Panel>
              <Panel title="Cities" subtitle="Shipping city on the order">
                <DataTable rows={data.cities} columns={orderColumns("City")} defaultSort="revenue" searchKeys={["key"]} csvName="insights-cities" />
              </Panel>
            </div>
          </div>
        ) : null}

        {data && tab === "searches" ? (
          <Panel title="What shoppers search for" subtitle="Searches with 0 results are products people want but can't find">
            <DataTable
              rows={data.searches}
              columns={[
                { key: "query", label: "Search", format: (v) => `“\u2068${String(v)}\u2069”` },
                { key: "searches", label: "Searches", align: "right", format: (v) => fmtInt(Number(v)) },
                { key: "sessions", label: "Sessions", align: "right", format: (v) => fmtInt(Number(v)) },
                {
                  key: "results",
                  label: "Results",
                  align: "right",
                  format: (v) =>
                    v === null || v === undefined ? (
                      "—"
                    ) : Number(v) === 0 ? (
                      <span className="font-medium text-ui-tag-red-text">0 · no results</span>
                    ) : (
                      fmtInt(Number(v))
                    ),
                },
              ]}
              defaultSort="searches"
              searchKeys={["query"]}
              csvName="insights-searches"
              pageSize={25}
            />
          </Panel>
        ) : null}

        {data && tab === "errors" ? (
          <Panel title="Storefront errors" subtitle="Grouped by message">
            <DataTable
              rows={data.errors}
              columns={[
                { key: "message", label: "Message", width: "45%", format: (v) => <span className="break-words">{String(v)}</span> },
                { key: "count", label: "Count", align: "right", format: (v) => fmtInt(Number(v)) },
                { key: "sessions", label: "Sessions", align: "right", format: (v) => fmtInt(Number(v)) },
                { key: "top_path", label: "Most common page", format: (v) => <span className="break-all">{v ? String(v) : "—"}</span> },
                { key: "last_seen", label: "Last seen", format: (v) => (v ? fmtWhen(String(v)) : "—") },
              ]}
              defaultSort="count"
              searchKeys={["message", "top_path"]}
              csvName="insights-errors"
            />
          </Panel>
        ) : null}

        {tab === "events" ? (
          <Panel title="Live events" subtitle="Every tracked action. Click a visitor or session to follow their journey.">
            <EventLog from={range.from} to={range.to} baseFilters={filters} />
          </Panel>
        ) : null}
      </div>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Insights",
  icon: ChartBar,
})

const Page = withStore(InsightsPage)

export default Page
