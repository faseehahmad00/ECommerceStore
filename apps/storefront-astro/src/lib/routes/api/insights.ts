import { sdk } from "@lib/config"
import { after } from "@lib/server/cache"
import {
  INSIGHTS_INGEST_HEADER,
  insightsIngestKey,
} from "@lib/util/insights-ingest-key"
import { NextResponse, type NextRequest } from "@lib/server/next-server"

const BOT_UA_RE =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|axios|node-fetch|go-http|java\/|monitor|uptime|scan/i

const WINDOW_MS = 60_000
const MAX_BATCHES_PER_WINDOW = 60
const buckets = new Map<string, { count: number; reset: number }>()

function clientIp(req: NextRequest): string {
  const headers = req.headers
  return (
    headers.get("cf-connecting-ip") ||
    headers.get("x-real-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  )
}

/** Fixed-window limit per client IP, so one script cannot flood the table. */
function allow(ip: string): boolean {
  const now = Date.now()
  const bucket = buckets.get(ip)
  if (!bucket || bucket.reset <= now) {
    if (buckets.size > 5000) {
      for (const [key, value] of buckets) {
        if (value.reset <= now) {
          buckets.delete(key)
        }
      }
    }
    buckets.set(ip, { count: 1, reset: now + WINDOW_MS })
    return true
  }
  bucket.count += 1
  return bucket.count <= MAX_BATCHES_PER_WINDOW
}

function country(req: NextRequest): string | undefined {
  const raw =
    req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country")
  const code = raw?.trim().toUpperCase()
  return code && /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : undefined
}

/**
 * Same-origin sink so the browser can fire-and-forget without CORS.
 * The response returns immediately. Medusa ingest runs after that.
 */
export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") || ""
  if (!ua || BOT_UA_RE.test(ua) || !allow(clientIp(req))) {
    return new NextResponse(null, { status: 204 })
  }

  let events: unknown[] = []
  try {
    const body = (await req.json()) as { events?: unknown[] }
    if (Array.isArray(body.events)) {
      events = body.events.slice(0, 25)
    }
  } catch {
    return new NextResponse(null, { status: 204 })
  }

  if (events.length) {
    const countryCode = country(req)
    const payload = {
      events: countryCode
        ? events.map((event) =>
            event && typeof event === "object"
              ? { ...(event as Record<string, unknown>), country: countryCode }
              : event
          )
        : events,
    }
    after(async () => {
      try {
        await sdk.client.fetch("/store/insights", {
          method: "POST",
          body: payload,
          headers: { [INSIGHTS_INGEST_HEADER]: insightsIngestKey() },
        })
      } catch {
        // Dropped analytics must not surface in the store.
      }
    })
  }

  return new NextResponse(null, { status: 204 })
}
