import { Button, Text } from "@medusajs/ui"
import { useMemo, useState, type ReactNode } from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  PREVIOUS_COLOR,
  SERIES,
  delta,
  downloadCsv,
  fmtBucket,
  fmtInt,
  fmtPct,
  toCsv,
} from "./format"

const AXIS = { fontSize: 11, fill: "currentColor", opacity: 0.6 }

export const Panel = ({
  title,
  subtitle,
  actions,
  children,
  className = "",
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}) => (
  <section
    className={`flex min-w-0 flex-col gap-3 rounded-lg border border-ui-border-base bg-ui-bg-base p-4 shadow-elevation-card-rest ${className}`}
  >
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <Text size="small" weight="plus" className="text-ui-fg-base">
          {title}
        </Text>
        {subtitle ? (
          <Text size="xsmall" className="text-ui-fg-subtle">
            {subtitle}
          </Text>
        ) : null}
      </div>
      {actions}
    </header>
    {children}
  </section>
)

export const KpiCard = ({
  label,
  value,
  current,
  previous,
  inverse = false,
  hint,
  showDelta,
}: {
  label: string
  value: string
  current: number
  previous: number
  inverse?: boolean
  hint?: string
  showDelta: boolean
}) => {
  const change = delta(current, previous)
  const good = change === null ? null : inverse ? change < 0 : change > 0
  const flat = change === 0
  return (
    <div
      className="flex flex-col gap-1 rounded-lg border border-ui-border-base bg-ui-bg-base p-4 shadow-elevation-card-rest"
      title={hint}
    >
      <Text size="xsmall" className="uppercase tracking-wide text-ui-fg-subtle">
        {label}
      </Text>
      <span className="text-2xl font-semibold tabular-nums text-ui-fg-base">{value}</span>
      {showDelta ? (
        <Text size="xsmall" className="tabular-nums text-ui-fg-subtle">
          {change === null ? (
            <span>no data in previous period</span>
          ) : (
            <>
              <span
                className={
                  flat ? "" : good ? "font-medium text-ui-tag-green-text" : "font-medium text-ui-tag-red-text"
                }
              >
                {flat ? "±0%" : `${change > 0 ? "▲" : "▼"} ${fmtPct(Math.abs(change))}`}
              </span>{" "}
              vs previous
            </>
          )}
        </Text>
      ) : null}
    </div>
  )
}

const ChartTooltip = ({
  active,
  payload,
  label,
  granularity,
  formatters,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string; dataKey: string; payload: Record<string, unknown> }>
  label?: string
  granularity: string
  formatters?: Record<string, (value: number) => string>
}) => {
  if (!active || !payload?.length) {
    return null
  }
  const prevBucket = payload[0]?.payload?.prev_bucket as string | undefined
  return (
    <div className="rounded-md border border-ui-border-base bg-ui-bg-base px-3 py-2 text-xs shadow-elevation-flyout">
      <div className="mb-1 font-medium text-ui-fg-base">
        {label ? fmtBucket(label, granularity) : ""}
        {prevBucket ? (
          <span className="font-normal text-ui-fg-subtle"> vs {fmtBucket(prevBucket, granularity)}</span>
        ) : null}
      </div>
      {payload.map((item) => {
        const format = formatters?.[item.dataKey] || fmtInt
        return (
          <div key={item.dataKey} className="flex items-center justify-between gap-4 tabular-nums">
            <span className="flex items-center gap-1.5 text-ui-fg-subtle">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: item.color }} />
              {item.name}
            </span>
            <span className="text-ui-fg-base">{format(Number(item.value) || 0)}</span>
          </div>
        )
      })}
    </div>
  )
}

export type SeriesDef = { key: string; label: string; color: string }

/** Lines over time, one shared y-axis; optional dashed previous-period line. */
export const TrendChart = ({
  data,
  series,
  granularity,
  compareKey,
  formatter,
  tooltipFormatter,
  height = 260,
  area = false,
}: {
  data: Array<Record<string, unknown>>
  series: SeriesDef[]
  granularity: string
  compareKey?: string
  formatter?: (value: number) => string
  tooltipFormatter?: (value: number) => string
  height?: number
  area?: boolean
}) => {
  const formatters: Record<string, (value: number) => string> = {}
  const tip = tooltipFormatter || formatter
  for (const s of series) {
    if (tip) formatters[s.key] = tip
  }
  if (compareKey && tip) {
    formatters[compareKey] = tip
  }
  const Chart = area ? AreaChart : LineChart
  return (
    <div className="text-ui-fg-base" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <Chart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
          <XAxis
            dataKey="bucket"
            tickFormatter={(value: string) => fmtBucket(value, granularity)}
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            width={formatter ? 84 : 40}
            allowDecimals={false}
            tickFormatter={(value: number) => (formatter ? formatter(value) : fmtInt(value))}
          />
          <Tooltip
            cursor={{ stroke: "currentColor", strokeOpacity: 0.2 }}
            content={<ChartTooltip granularity={granularity} formatters={formatters} />}
          />
          {compareKey ? (
            <Line
              type="monotone"
              dataKey={compareKey}
              name="Previous period"
              stroke={PREVIOUS_COLOR}
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
            />
          ) : null}
          {series.map((s) =>
            area ? (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                fill={s.color}
                fillOpacity={0.12}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ) : (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            )
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  )
}

export const Legend = ({ items }: { items: Array<{ label: string; color: string; dashed?: boolean }> }) => (
  <div className="flex flex-wrap gap-x-4 gap-y-1">
    {items.map((item) => (
      <span key={item.label} className="flex items-center gap-1.5 text-xs text-ui-fg-subtle">
        <span
          className="inline-block w-4"
          style={{
            borderTop: `2px ${item.dashed ? "dashed" : "solid"} ${item.color}`,
          }}
        />
        {item.label}
      </span>
    ))}
  </div>
)

/** Simple vertical bars (one series), e.g. orders by hour. */
export const ColumnChart = ({
  data,
  dataKey,
  label,
  xKey,
  xFormatter,
  color = SERIES[0],
  height = 200,
}: {
  data: Array<Record<string, unknown>>
  dataKey: string
  label: string
  xKey: string
  xFormatter?: (value: string | number) => string
  color?: string
  height?: number
}) => (
  <div className="text-ui-fg-base" style={{ height }}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
        <XAxis
          dataKey={xKey}
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          tickFormatter={xFormatter}
          interval="preserveStartEnd"
        />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
        <Tooltip
          cursor={{ fill: "currentColor", fillOpacity: 0.05 }}
          formatter={(value: number) => [fmtInt(value), label]}
          labelFormatter={(value: string | number) => (xFormatter ? xFormatter(value) : String(value))}
          contentStyle={{ fontSize: 12, borderRadius: 6 }}
        />
        <Bar dataKey={dataKey} name={label} fill={color} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  </div>
)

/** Funnel as horizontal bars with step-to-step and overall conversion. */
export const Funnel = ({ steps }: { steps: Array<{ step: string; value: number }> }) => {
  const top = Math.max(1, steps[0]?.value || 0)
  return (
    <div className="flex flex-col gap-2">
      {steps.map((step, index) => {
        const prev = index ? steps[index - 1].value : step.value
        const width = Math.max(step.value ? 2 : 0, Math.min(100, (step.value / top) * 100))
        return (
          <div key={step.step} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-ui-fg-base">{step.step}</span>
              <span className="tabular-nums text-ui-fg-subtle">
                <span className="font-medium text-ui-fg-base">{fmtInt(step.value)}</span>
                {index ? ` · ${fmtPct(prev ? step.value / prev : 0)} of previous step` : ""}
              </span>
            </div>
            <div className="h-3 w-full rounded bg-ui-bg-subtle">
              <div
                className="h-3 rounded"
                style={{ width: `${width}%`, background: SERIES[0] }}
                title={`${fmtInt(step.value)} (${fmtPct(step.value / top)} of sessions)`}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Share of a total by category: donut plus a labelled list (never color alone). */
export const ShareChart = ({
  rows,
  valueKey,
  labelKey = "key",
  formatter = fmtInt,
  labels,
}: {
  rows: Array<Record<string, unknown>>
  valueKey: string
  labelKey?: string
  formatter?: (value: number) => string
  labels?: Record<string, string>
}) => {
  const sorted = [...rows].sort((a, b) => Number(b[valueKey]) - Number(a[valueKey]))
  const top = sorted.slice(0, 5)
  const rest = sorted.slice(5).reduce((sum, row) => sum + (Number(row[valueKey]) || 0), 0)
  const data = [
    ...top.map((row) => ({
      name: labels?.[String(row[labelKey])] || String(row[labelKey]),
      value: Number(row[valueKey]) || 0,
    })),
    ...(rest ? [{ name: "Other", value: rest }] : []),
  ]
  const total = data.reduce((sum, d) => sum + d.value, 0)
  if (!total) {
    return <Empty />
  }
  return (
    <div className="flex items-center gap-4">
      <div className="h-32 w-32 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={36}
              outerRadius={60}
              paddingAngle={1}
              stroke="var(--bg-base, #fff)"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={entry.name === "Other" ? PREVIOUS_COLOR : SERIES[index % SERIES.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [`${formatter(value)} (${fmtPct(value / total)})`, name]}
              contentStyle={{ fontSize: 12, borderRadius: 6 }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex min-w-0 flex-1 flex-col gap-1">
        {data.map((entry, index) => (
          <li key={entry.name} className="flex items-center justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-1.5 text-ui-fg-base">
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ background: entry.name === "Other" ? PREVIOUS_COLOR : SERIES[index % SERIES.length] }}
              />
              <span className={`truncate ${labels ? "" : "capitalize"}`}>{entry.name}</span>
            </span>
            <span className="tabular-nums text-ui-fg-subtle">
              {formatter(entry.value)} · {fmtPct(entry.value / total, 0)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const Empty = ({ text = "No data for this range and filters." }: { text?: string }) => (
  <Text size="small" className="py-6 text-center text-ui-fg-muted">
    {text}
  </Text>
)

export type Column<T> = {
  key: keyof T & string
  label: string
  align?: "left" | "right"
  format?: (value: T[keyof T], row: T) => ReactNode
  csv?: (row: T) => unknown
  width?: string
}

/** Client-side sortable, searchable table with CSV export of what's shown. */
export function DataTable<T extends Record<string, unknown>>({
  rows,
  columns,
  defaultSort,
  searchKeys,
  csvName,
  pageSize = 15,
  onRowClick,
}: {
  rows: T[]
  columns: Column<T>[]
  defaultSort: keyof T & string
  searchKeys?: Array<keyof T & string>
  csvName: string
  pageSize?: number
  onRowClick?: (row: T) => void
}) {
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({ key: defaultSort, dir: "desc" })
  const [query, setQuery] = useState("")
  const [showAll, setShowAll] = useState(false)

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    const list = term && searchKeys?.length
      ? rows.filter((row) => searchKeys.some((key) => String(row[key] ?? "").toLowerCase().includes(term)))
      : rows
    const dir = sort.dir === "asc" ? 1 : -1
    return [...list].sort((a, b) => {
      const av = a[sort.key]
      const bv = b[sort.key]
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * dir
      }
      return String(av ?? "").localeCompare(String(bv ?? "")) * dir
    })
  }, [rows, query, sort, searchKeys])

  const visible = showAll ? filtered : filtered.slice(0, pageSize)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {searchKeys?.length ? (
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search…"
            className="h-8 w-full max-w-xs rounded-md border border-ui-border-base bg-ui-bg-field px-2 text-xs text-ui-fg-base outline-none focus:border-ui-border-interactive"
          />
        ) : (
          <span />
        )}
        <Button
          size="small"
          variant="transparent"
          onClick={() =>
            downloadCsv(
              `${csvName}.csv`,
              toCsv(
                filtered.map((row) => {
                  const out: Record<string, unknown> = {}
                  for (const c of columns) out[c.key] = c.csv ? c.csv(row) : row[c.key]
                  return out
                }),
                columns
              )
            )
          }
        >
          Export CSV
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-ui-border-base">
              {columns.map((column) => {
                const active = sort.key === column.key
                return (
                  <th
                    key={column.key}
                    className={`cursor-pointer select-none whitespace-nowrap px-2 py-2 font-medium text-ui-fg-subtle hover:text-ui-fg-base ${
                      column.align === "right" ? "text-right" : "text-left"
                    }`}
                    style={column.width ? { width: column.width } : undefined}
                    onClick={() =>
                      setSort((current) => ({
                        key: column.key,
                        dir: current.key === column.key && current.dir === "desc" ? "asc" : "desc",
                      }))
                    }
                    aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  >
                    {column.label}
                    <span className="ml-1 inline-block w-2">{active ? (sort.dir === "asc" ? "↑" : "↓") : ""}</span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr
                key={index}
                className={`border-b border-ui-border-base last:border-0 ${onRowClick ? "cursor-pointer hover:bg-ui-bg-base-hover" : ""}`}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-2 py-2 align-top text-ui-fg-base ${
                      column.align === "right" ? "text-right tabular-nums" : "text-left"
                    }`}
                  >
                    {column.format ? column.format(row[column.key], row) : String(row[column.key] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length ? <Empty /> : null}
      </div>
      {filtered.length > pageSize ? (
        <div>
          <Button size="small" variant="transparent" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show fewer" : `Show all ${filtered.length}`}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/** Merge current and previous series so one tooltip shows both. */
export function withPrevious<T extends { bucket: string }>(
  current: T[],
  previous: T[],
  key: keyof T & string
) {
  return current.map((point, index) => ({
    ...point,
    prev: previous[index] ? Number(previous[index][key]) || 0 : null,
    prev_bucket: previous[index]?.bucket,
  }))
}

export { SERIES }
