/**
 * First-party storefront analytics. Fire-and-forget: events are queued in
 * memory and sent with sendBeacon (or a keepalive fetch) to the same-origin
 * /api/insights sink. Nothing here ever throws into, or waits on, the page.
 */
const VISITOR_KEY = "store_visitor_id"
const SESSION_KEY = "store_session"
const ID_RE = /^[A-Za-z0-9_-]{8,80}$/

type MetadataValue = string | number | boolean | null

type InsightPayload = {
  type: string
  path?: string
  title?: string
  product_handle?: string
  product_id?: string
  variant_id?: string
  quantity?: number
  order_id?: string
  message?: string
  metadata?: Record<string, MetadataValue>
}

type SessionSource = {
  source: string
  medium?: string
  campaign?: string
  referrer?: string
}

type QueuedEvent = InsightPayload & {
  visitor_id: string
  session_id: string
  device?: string
  locale?: string
  source?: string
  medium?: string
  campaign?: string
  referrer?: string
}

const queue: QueuedEvent[] = []
let flushTimer = 0
const recentErrors = new Map<string, number>()

function randomId(prefix: string) {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  let hex = ""
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, "0")
  }
  return `${prefix}${hex}`
}

function readKey(storage: Storage, key: string) {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function writeKey(storage: Storage, key: string, value: string) {
  try {
    storage.setItem(key, value)
  } catch {
    // Private mode can block storage. Events still send for this page.
  }
}

/** Like firstTimeThisSession, but remembered on this device across visits. */
export function firstTimeOnDevice(flag: string): boolean {
  try {
    const key = `store_once_${flag}`.slice(0, 120)
    if (readKey(localStorage, key)) {
      return false
    }
    writeKey(localStorage, key, "1")
  } catch {
    // Storage blocked: count it; the dashboard counts distinct orders anyway.
  }
  return true
}

/**
 * A session is shared by every tab of this browser and ends after 30 minutes
 * without activity, or when the visitor comes back through a different
 * campaign link (the same rule Google Analytics uses). Opening a second tab
 * is not a second session.
 */
const SESSION_TIMEOUT_MS = 30 * 60 * 1000

type StoredSession = {
  id: string
  last: number
  source: SessionSource
  flags: string[]
}

let memorySession: StoredSession | null = null

function readSession(): StoredSession | null {
  const raw = readKey(localStorage, SESSION_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as StoredSession
      if (
        parsed &&
        typeof parsed.id === "string" &&
        ID_RE.test(parsed.id) &&
        typeof parsed.last === "number" &&
        parsed.source &&
        typeof parsed.source.source === "string"
      ) {
        return { ...parsed, flags: Array.isArray(parsed.flags) ? parsed.flags : [] }
      }
    } catch {
      // fall through
    }
  }
  return memorySession
}

function writeSession(session: StoredSession) {
  memorySession = session
  writeKey(localStorage, SESSION_KEY, JSON.stringify(session))
}

function currentSession(): StoredSession {
  const now = Date.now()
  const arriving = arrivalSource()
  const existing = readSession()
  const campaignChanged =
    !!existing &&
    !!arriving.campaign &&
    (arriving.campaign !== existing.source.campaign ||
      arriving.source !== existing.source.source)

  const session: StoredSession =
    existing &&
    now - existing.last < SESSION_TIMEOUT_MS &&
    !campaignChanged
      ? { ...existing, last: now }
      : { id: randomId("s"), last: now, source: arriving, flags: [] }
  writeSession(session)
  return session
}

/** Read and mark a once-per-session flag. Returns true the first time. */
export function firstTimeThisSession(flag: string): boolean {
  try {
    const session = currentSession()
    if (session.flags.includes(flag)) {
      return false
    }
    writeSession({ ...session, flags: [...session.flags, flag].slice(-20) })
  } catch {
    // Storage blocked: count it; the server dedupes per session anyway.
  }
  return true
}

function identity() {
  let visitorId = readKey(localStorage, VISITOR_KEY)
  let isNewVisitor = false
  if (!visitorId || !ID_RE.test(visitorId)) {
    visitorId = randomId("v")
    writeKey(localStorage, VISITOR_KEY, visitorId)
    isNewVisitor = true
  }
  const session = currentSession()
  return { visitorId, sessionId: session.id, source: session.source, isNewVisitor }
}

function detectDevice(): string {
  const ua = navigator.userAgent || ""
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) {
    return "tablet"
  }
  // iPadOS reports itself as a Mac; a touch screen gives it away.
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) {
    return "tablet"
  }
  if (/Mobi|iPhone|iPod|Android|IEMobile|Opera Mini/i.test(ua)) {
    return "mobile"
  }
  return "desktop"
}

function detectLocale(pathname: string): string {
  return /^\/[a-z]{2}\/ur(\/|$)/i.test(pathname) ? "ur" : "en"
}

function clean(value: string | null | undefined, max = 80) {
  const trimmed = (value || "").trim().toLowerCase().slice(0, max)
  return trimmed || undefined
}

/**
 * Where this page view came from: UTM tags first, then an external referrer
 * host, otherwise "direct". A session keeps the source of its first page.
 */
function arrivalSource(): SessionSource {
  const params = new URLSearchParams(window.location.search)
  let referrerHost: string | undefined
  try {
    if (document.referrer) {
      const ref = new URL(document.referrer)
      if (ref.hostname && ref.hostname !== window.location.hostname) {
        referrerHost = ref.hostname.replace(/^www\./, "").toLowerCase()
      }
    }
  } catch {
    // ignore malformed referrers
  }

  const utmSource = clean(params.get("utm_source"))
  return {
    source: utmSource || referrerHost || "direct",
    medium: clean(params.get("utm_medium")),
    campaign: clean(params.get("utm_campaign"), 120),
    referrer: referrerHost,
  }
}

function scheduleFlush() {
  if (flushTimer) {
    return
  }
  flushTimer = window.setTimeout(() => {
    flushTimer = 0
    flushInsights()
  }, 400)
}

function flushInsights() {
  if (!queue.length) {
    return
  }
  const batch = queue.splice(0, 25)
  const body = JSON.stringify({ events: batch })
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" })
      if (navigator.sendBeacon("/api/insights", blob)) {
        if (queue.length) {
          scheduleFlush()
        }
        return
      }
    }
  } catch {
    // fall through to fetch
  }
  fetch("/api/insights", {
    method: "POST",
    body,
    headers: { "content-type": "application/json" },
    keepalive: true,
  }).catch(() => undefined)
  if (queue.length) {
    scheduleFlush()
  }
}

export function trackInsight(event: InsightPayload) {
  if (typeof window === "undefined" || navigator.webdriver) {
    return
  }
  try {
    const { visitorId, sessionId, source, isNewVisitor } = identity()
    const context = {
      visitor_id: visitorId,
      session_id: sessionId,
      device: detectDevice(),
      locale: detectLocale(window.location.pathname),
      source: source.source,
      medium: source.medium,
      campaign: source.campaign,
      referrer: source.referrer,
    }
    if (isNewVisitor) {
      queue.push({
        ...context,
        type: "visitor_new",
        path: window.location.pathname,
      })
    }
    if (event.type === "error") {
      const key = (event.message || "").slice(0, 180)
      const now = Date.now()
      const last = recentErrors.get(key) || 0
      if (key && now - last < 30_000) {
        scheduleFlush()
        return
      }
      recentErrors.set(key, now)
    }
    queue.push({
      ...event,
      ...context,
      path: event.path || window.location.pathname,
      title: event.title || document.title || undefined,
    })
    scheduleFlush()
  } catch {
    // Analytics never interrupts the shopper.
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushInsights)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushInsights()
    }
  })
}
