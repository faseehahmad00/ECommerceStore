import { createHmac } from "crypto"
import { resolveOrderConfirmSecret } from "./order-confirm-secret"

/**
 * Key the storefront server sends with each Insights batch so the backend
 * accepts it. Derived from the ORDER_CONFIRM_SECRET both apps already share.
 * Server-only: never import this into a browser island.
 *
 * Same algorithm as apps/backend/src/lib/insights-ingest-key.ts.
 */
export const INSIGHTS_INGEST_HEADER = "x-store-insights-key"

const LABEL = "storefront-insights-ingest-v1"

export function insightsIngestKey(
  rawSecret: string | undefined = process.env.ORDER_CONFIRM_SECRET
): string {
  return createHmac("sha256", resolveOrderConfirmSecret(rawSecret))
    .update(LABEL)
    .digest("base64url")
}
