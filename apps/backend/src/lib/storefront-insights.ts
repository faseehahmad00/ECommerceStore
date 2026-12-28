import { storeTimezone } from "./store-profile"

export const INSIGHT_EVENT_TYPES = [
  "visitor_new",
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
] as const

export type InsightEventType = (typeof INSIGHT_EVENT_TYPES)[number]

export const INSIGHT_DEVICES = ["mobile", "tablet", "desktop"] as const
export const INSIGHT_LOCALES = ["en", "ur"] as const
export const INSIGHT_GRANULARITIES = ["day", "week", "month"] as const
export type InsightGranularity = (typeof INSIGHT_GRANULARITIES)[number]

const TYPE_SET = new Set<string>(INSIGHT_EVENT_TYPES)
const DEVICE_SET = new Set<string>(INSIGHT_DEVICES)
const LOCALE_SET = new Set<string>(INSIGHT_LOCALES)
const ID_RE = /^[A-Za-z0-9_-]{8,80}$/
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const COUNTRY_RE = /^[A-Z]{2}$/
const SOURCE_RE = /^[a-z0-9][a-z0-9._ -]{0,79}$/
export const MAX_RANGE_DAYS = 366

const PRIVATE_PARAM_RE =
  /^(token|email|cart_id|payment_intent|payment_intent_client_secret|redirect_status|redirectresult|cn|password)$/i

/** Never store reset/verify tokens, emails or payment references in paths. */
export function stripPrivateParams(path: unknown): unknown {
  if (typeof path !== "string" || !path.includes("?")) {
    return path
  }
  const [base, query = ""] = path.split("?", 2)
  const params = new URLSearchParams(query)
  for (const name of [...params.keys()]) {
    if (PRIVATE_PARAM_RE.test(name)) {
      params.delete(name)
    }
  }
  const rest = params.toString()
  return rest ? `${base}?${rest}` : base
}

export type InsightEventInput = {
  visitor_id?: unknown
  session_id?: unknown
  type?: unknown
  path?: unknown
  title?: unknown
  product_handle?: unknown
  product_id?: unknown
  variant_id?: unknown
  quantity?: unknown
  order_id?: unknown
  message?: unknown
  metadata?: unknown
  source?: unknown
  medium?: unknown
  campaign?: unknown
  referrer?: unknown
  device?: unknown
  locale?: unknown
  country?: unknown
}

export type InsightEventRecord = {
  visitor_id: string
  session_id: string
  type: InsightEventType
  path: string | null
  title: string | null
  product_handle: string | null
  product_id: string | null
  variant_id: string | null
  quantity: number | null
  order_id: string | null
  message: string | null
  metadata: Record<string, string | number | boolean | null> | null
  source: string | null
  medium: string | null
  campaign: string | null
  referrer: string | null
  device: string | null
  locale: string | null
  country: string | null
}

function clip(value: unknown, max: number): string | null {
  if (typeof value !== "string") {
    return null
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }
  return trimmed.slice(0, max)
}

function clipId(value: unknown): string | null {
  if (typeof value !== "string" || !ID_RE.test(value)) {
    return null
  }
  return value
}

function oneOf(value: unknown, allowed: Set<string>): string | null {
  return typeof value === "string" && allowed.has(value) ? value : null
}

function clipMetadata(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null
  }
  const out: Record<string, string | number | boolean | null> = {}
  for (const [key, raw] of Object.entries(value).slice(0, 8)) {
    const safeKey = key.trim().slice(0, 40)
    if (!safeKey) {
      continue
    }
    if (raw === null || typeof raw === "boolean") {
      out[safeKey] = raw
    } else if (typeof raw === "number" && Number.isFinite(raw)) {
      out[safeKey] = raw
    } else if (typeof raw === "string") {
      out[safeKey] = raw.trim().slice(0, 200)
    }
  }
  return Object.keys(out).length ? out : null
}

/** Well-known referrer hosts grouped under one readable source name. */
const SOURCE_ALIASES: Array<[RegExp, string]> = [
  [/(^|\.)google\./, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)yahoo\./, "yahoo"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(twitter\.com|x\.com|t\.co)$/, "x"],
  [/(^|\.)(chatgpt\.com|chat\.openai\.com)$/, "chatgpt"],
  [/(^|\.)perplexity\.ai$/, "perplexity"],
  [/(^|\.)claude\.ai$/, "claude"],
]

export function normalizeSource(value: unknown): string | null {
  if (typeof value !== "string") {
    return null
  }
  const raw = value.trim().toLowerCase().replace(/^www\./, "").slice(0, 80)
  if (!raw) {
    return null
  }
  for (const [pattern, name] of SOURCE_ALIASES) {
    if (pattern.test(raw)) {
      return name
    }
  }
  return SOURCE_RE.test(raw) ? raw : null
}

export function sanitizeStorefrontEvents(
  events: InsightEventInput[] | null | undefined
): InsightEventRecord[] {
  if (!Array.isArray(events)) {
    return []
  }
  const records: InsightEventRecord[] = []
  for (const event of events.slice(0, 25)) {
    const visitorId = clipId(event?.visitor_id)
    const sessionId = clipId(event?.session_id)
    const type = typeof event?.type === "string" ? event.type : ""
    if (!visitorId || !sessionId || !TYPE_SET.has(type)) {
      continue
    }
    const quantityRaw = Number(event.quantity)
    const quantity =
      Number.isFinite(quantityRaw) && quantityRaw > 0 && quantityRaw <= 99
        ? Math.floor(quantityRaw)
        : null
    const countryRaw =
      typeof event.country === "string" ? event.country.trim().toUpperCase() : ""
    records.push({
      visitor_id: visitorId,
      session_id: sessionId,
      type: type as InsightEventType,
      path: clip(stripPrivateParams(event.path), 300),
      title: clip(event.title, 200),
      product_handle: clip(event.product_handle, 200),
      product_id: clip(event.product_id, 80),
      variant_id: clip(event.variant_id, 80),
      quantity,
      order_id: clip(event.order_id, 80),
      message: clip(event.message, 500),
      metadata: clipMetadata(event.metadata),
      source: normalizeSource(event.source) || "direct",
      medium: clip(event.medium, 80)?.toLowerCase() ?? null,
      campaign: clip(event.campaign, 120)?.toLowerCase() ?? null,
      referrer: clip(event.referrer, 120)?.toLowerCase() ?? null,
      device: oneOf(event.device, DEVICE_SET),
      locale: oneOf(event.locale, LOCALE_SET),
      country: COUNTRY_RE.test(countryRaw) ? countryRaw : null,
    })
  }
  return records
}

const BOT_UA_RE =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|curl|wget|python-requests|scrapy/i

export function isBotUserAgent(ua: string | undefined | null): boolean {
  return Boolean(ua && BOT_UA_RE.test(ua))
}

export function storeDayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: storeTimezone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

export function storeToday(): string {
  return storeDayKey(new Date())
}

/** The moment a calendar day starts in a time zone, daylight saving included. */
export function startOfDay(day: string, timeZone = storeTimezone()): Date {
  const wanted = Date.parse(`${day}T00:00:00Z`)
  const wallClock = (at: number) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
        .formatToParts(new Date(at))
        .map(({ type, value }) => [type, Number(value)])
    )
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
  }
  let at = wanted
  for (let i = 0; i < 2; i++) {
    at += wanted - wallClock(at)
  }
  return new Date(at)
}

/** Day arithmetic on YYYY-MM-DD strings (calendar days). */
export function addDays(day: string, days: number): string {
  const ms = Date.parse(`${day}T00:00:00Z`) + days * 86400000
  return new Date(ms).toISOString().slice(0, 10)
}

export function daySpan(from: string, to: string): number {
  return (
    Math.round(
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000
    ) + 1
  )
}

export function defaultInsightRange(days = 30): { from: string; to: string } {
  const to = storeToday()
  const span = Math.min(Math.max(days, 1), MAX_RANGE_DAYS)
  return { from: addDays(to, -(span - 1)), to }
}

export type InsightRange = {
  from: string
  to: string
  fromDate: Date
  toDate: Date
  days: number
}

export function rangeFromDays(from: string, to: string): InsightRange {
  return {
    from,
    to,
    fromDate: startOfDay(from),
    toDate: new Date(startOfDay(addDays(to, 1)).getTime() - 1),
    days: daySpan(from, to),
  }
}

export function parseInsightDayRange(fromRaw: unknown, toRaw: unknown): InsightRange {
  const fallback = defaultInsightRange(30)
  const from = typeof fromRaw === "string" && DAY_RE.test(fromRaw) ? fromRaw : fallback.from
  const to = typeof toRaw === "string" && DAY_RE.test(toRaw) ? toRaw : fallback.to
  const [start, end] = from <= to ? [from, to] : [to, from]
  const cappedStart =
    daySpan(start, end) > MAX_RANGE_DAYS ? addDays(end, -(MAX_RANGE_DAYS - 1)) : start
  return rangeFromDays(cappedStart, end)
}

/** The equally long period immediately before `range`. */
export function previousRange(range: InsightRange): InsightRange {
  const to = addDays(range.from, -1)
  return rangeFromDays(addDays(to, -(range.days - 1)), to)
}

export function parseGranularity(value: unknown, days: number): InsightGranularity {
  if (
    typeof value === "string" &&
    (INSIGHT_GRANULARITIES as readonly string[]).includes(value)
  ) {
    return value as InsightGranularity
  }
  return days > 120 ? "week" : "day"
}

/** Start day of the bucket that contains `day` (weeks start on Monday). */
export function bucketStart(day: string, granularity: InsightGranularity): string {
  if (granularity === "month") {
    return `${day.slice(0, 7)}-01`
  }
  if (granularity === "week") {
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
    return addDays(day, -((weekday + 6) % 7))
  }
  return day
}

export function eachBucket(
  from: string,
  to: string,
  granularity: InsightGranularity
): string[] {
  const out: string[] = []
  let cursor = bucketStart(from, granularity)
  while (cursor <= to && out.length < 400) {
    out.push(cursor)
    if (granularity === "month") {
      const [y, m] = cursor.split("-").map(Number)
      cursor = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
    } else {
      cursor = addDays(cursor, granularity === "week" ? 7 : 1)
    }
  }
  return out
}

export function likeTerm(value: unknown): string | null {
  if (typeof value !== "string") {
    return null
  }
  const trimmed = value.trim().slice(0, 80)
  if (!trimmed) {
    return null
  }
  return `%${trimmed.replace(/[%_\\]/g, "")}%`
}
