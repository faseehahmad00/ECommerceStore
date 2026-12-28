import { createHmac, timingSafeEqual } from "crypto"
import { resolveOrderConfirmSecret } from "./order-confirm-secret"

/**
 * POST /store/insights only needs the public publishable key, so without this
 * anyone could post made-up events and skew the Insights dashboard. The
 * storefront server signs its calls with a key derived from the
 * ORDER_CONFIRM_SECRET both apps already share, so no new secret has to be
 * configured. Browsers never see it: they post to the storefront, which
 * forwards from its server.
 *
 * Keep in step with apps/storefront-astro/src/lib/util/insights-ingest-key.ts.
 */
export const INSIGHTS_INGEST_HEADER = "x-store-insights-key"

const LABEL = "storefront-insights-ingest-v1"

export function insightsIngestKey(secret: string): string {
  return createHmac("sha256", secret).update(LABEL).digest("base64url")
}

export function hasValidIngestKey(
  provided: string | string[] | undefined,
  rawSecret: string | undefined = process.env.ORDER_CONFIRM_SECRET
): boolean {
  const value = Array.isArray(provided) ? provided[0] : provided
  if (!value) {
    return false
  }
  let expected: string
  try {
    expected = insightsIngestKey(resolveOrderConfirmSecret(rawSecret))
  } catch {
    return false
  }
  const a = Buffer.from(value)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}
