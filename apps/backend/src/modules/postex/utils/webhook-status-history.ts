export type PostexStatusHistoryEntry = {
  transactionStatusMessage?: string
  transactionStatusMessageCode?: string
  updatedAt?: string
}

/**
 * Append a webhook status onto the existing journey history.
 * Skips duplicate consecutive status(+code) rows.
 */
export function appendWebhookStatusHistory(
  existingHistoryJson: string | null | undefined,
  next: {
    status: string | null
    statusCode: string | null
    statusUpdateDatetime: string | null
    /** When PostEx sends a full history array, prefer that over append. */
    statusHistory?: PostexStatusHistoryEntry[] | null
  }
): string | null {
  if (next.statusHistory?.length) {
    return JSON.stringify(next.statusHistory)
  }

  if (!next.status) {
    return existingHistoryJson || null
  }

  let history: PostexStatusHistoryEntry[] = []
  if (existingHistoryJson) {
    try {
      const parsed = JSON.parse(existingHistoryJson)
      if (Array.isArray(parsed)) {
        history = parsed.filter(
          (entry): entry is PostexStatusHistoryEntry =>
            Boolean(entry) && typeof entry === "object"
        )
      }
    } catch {
      history = []
    }
  }

  const last = history[history.length - 1]
  const sameMessage =
    last?.transactionStatusMessage?.trim() === next.status.trim()
  const sameCode =
    !next.statusCode ||
    last?.transactionStatusMessageCode === next.statusCode
  if (sameMessage && sameCode) {
    return JSON.stringify(history)
  }

  history.push({
    transactionStatusMessage: next.status,
    ...(next.statusCode
      ? { transactionStatusMessageCode: next.statusCode }
      : {}),
    updatedAt: next.statusUpdateDatetime || new Date().toISOString(),
  })

  return JSON.stringify(history)
}
