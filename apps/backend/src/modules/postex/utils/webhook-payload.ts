/**
 * PostEx does not document the status-webhook JSON shape in the merchant guide.
 * These helpers extract fields flexibly so we can tighten once live payloads arrive.
 */

export type ParsedPostexWebhook = {
  trackingNumber: string | null
  orderRefNumber: string | null
  status: string | null
  statusCode: string | null
  statusUpdateDatetime: string | null
  statusHistory: Array<{
    transactionStatusMessage?: string
    transactionStatusMessageCode?: string
  }> | null
  /** Original body for debugging / tightening */
  raw: unknown
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return null
}

function pickString(
  source: Record<string, unknown> | null,
  keys: string[]
): string | null {
  if (!source) {
    return null
  }
  for (const key of keys) {
    const value = source[key]
    if (typeof value === "string" && value.trim()) {
      return value.trim()
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value)
    }
  }
  return null
}

function unwrapCandidates(raw: unknown): Record<string, unknown>[] {
  const root = asRecord(raw)
  const candidates: Record<string, unknown>[] = []
  if (root) {
    candidates.push(root)
    const dist = root.dist
    if (Array.isArray(dist)) {
      for (const item of dist) {
        const rec = asRecord(item)
        if (rec) {
          candidates.push(rec)
          const nested = asRecord(rec.trackingResponse)
          if (nested) {
            candidates.push(nested)
          }
        }
      }
    } else {
      const distRec = asRecord(dist)
      if (distRec) {
        candidates.push(distRec)
        const nested = asRecord(distRec.trackingResponse)
        if (nested) {
          candidates.push(nested)
        }
      }
    }
    const data = asRecord(root.data)
    if (data) {
      candidates.push(data)
    }
    const payload = asRecord(root.payload)
    if (payload) {
      candidates.push(payload)
    }
  }
  return candidates
}

function pickHistory(
  source: Record<string, unknown> | null
): ParsedPostexWebhook["statusHistory"] {
  if (!source) {
    return null
  }
  const history = source.transactionStatusHistory ?? source.statusHistory
  if (!Array.isArray(history)) {
    return null
  }
  return history
    .map((entry) => {
      const rec = asRecord(entry)
      if (!rec) {
        return null
      }
      return {
        transactionStatusMessage: pickString(rec, [
          "transactionStatusMessage",
          "statusMessage",
          "message",
        ]) || undefined,
        transactionStatusMessageCode: pickString(rec, [
          "transactionStatusMessageCode",
          "statusCode",
          "code",
        ]) || undefined,
      }
    })
    .filter(Boolean) as ParsedPostexWebhook["statusHistory"]
}

export function parsePostexWebhookPayload(raw: unknown): ParsedPostexWebhook {
  const candidates = unwrapCandidates(raw)

  let trackingNumber: string | null = null
  let orderRefNumber: string | null = null
  let status: string | null = null
  let statusCode: string | null = null
  let statusUpdateDatetime: string | null = null
  let statusHistory: ParsedPostexWebhook["statusHistory"] = null

  for (const candidate of candidates) {
    trackingNumber =
      trackingNumber ||
      pickString(candidate, [
        "trackingNumber",
        "TrackingNumber",
        "tracking_number",
        "cn",
        "consignmentNumber",
      ])
    orderRefNumber =
      orderRefNumber ||
      pickString(candidate, [
        "orderRefNumber",
        "OrderRefNumber",
        // Live PostEx status webhooks use this key
        "orderReferenceNumber",
        "order_ref",
        "orderRef",
        "merchantOrderId",
        "reference",
      ])
    status =
      status ||
      pickString(candidate, [
        "transactionStatus",
        "orderStatus",
        "status",
        "transactionStatusMessage",
        "statusMessage",
      ])
    statusCode =
      statusCode ||
      pickString(candidate, [
        "transactionStatusMessageCode",
        "statusCode",
        "orderStatusId",
        "statusId",
      ])
    statusUpdateDatetime =
      statusUpdateDatetime ||
      pickString(candidate, [
        "statusUpdateDatetime",
        "statusUpdateDateTime",
        "updatedAt",
        "updated_at",
        "eventTime",
      ])
    statusHistory = statusHistory || pickHistory(candidate)
  }

  return {
    trackingNumber,
    orderRefNumber,
    status,
    statusCode,
    statusUpdateDatetime,
    statusHistory,
    raw,
  }
}
