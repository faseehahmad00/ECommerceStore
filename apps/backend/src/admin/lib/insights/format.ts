import { storeTimezone } from "../store-context"

export { fmtMoney, fmtMoneyCompact, storeToday } from "../store-context"

/** Categorical slots, used in this fixed order (validated reference palette). */
export const SERIES = [
  "#257de0", // 1 blue
  "#f47230", // 2 orange
  "#00b894", // 3 aqua
  "#f2a600", // 4 yellow
  "#ee7fac", // 5 magenta
  "#008a17", // 6 green
] as const

export const PREVIOUS_COLOR = "#9ca3af"

export function shiftDay(day: string, days: number) {
  const ms = Date.parse(`${day}T00:00:00Z`) + days * 86400000
  return new Date(ms).toISOString().slice(0, 10)
}

export function monthStart(day: string) {
  return `${day.slice(0, 7)}-01`
}

export function previousMonthRange(day: string) {
  const end = shiftDay(monthStart(day), -1)
  return { from: monthStart(end), to: end }
}

const intFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 })
const decFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })

export function fmtInt(value: number) {
  return intFmt.format(Math.round(value || 0))
}

export function fmtDec(value: number) {
  return decFmt.format(value || 0)
}

export function fmtPct(value: number, digits = 1) {
  if (!Number.isFinite(value)) {
    return "—"
  }
  return `${(value * 100).toFixed(digits)}%`
}

/** Relative change, or null when there is nothing to compare against. */
export function delta(current: number, previous: number): number | null {
  if (!previous) {
    return current ? null : 0
  }
  return (current - previous) / previous
}

export function fmtBucket(bucket: string, granularity: string) {
  const date = new Date(`${bucket}T00:00:00Z`)
  if (granularity === "month") {
    return date.toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" })
  }
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" })
}

export function fmtWhen(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString("en-GB", {
    timeZone: storeTimezone(),
    hour12: false,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

export function toCsv(rows: Array<Record<string, unknown>>, columns: Array<{ key: string; label: string }>) {
  const escape = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const lines = [columns.map((c) => escape(c.label)).join(",")]
  for (const row of rows) {
    lines.push(columns.map((c) => escape(row[c.key])).join(","))
  }
  return lines.join("\n")
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
