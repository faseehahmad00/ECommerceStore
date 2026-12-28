/**
 * Helpers for guest/owner access on the order confirmation page.
 * Kept pure for unit coverage via Node assert scripts when needed.
 */

export function uniqueOrderConfirmTokens(
  ...candidates: Array<string | null | undefined>
): Array<string | null> {
  const seen = new Set<string>()
  const tokens: Array<string | null> = []
  for (const candidate of candidates) {
    if (!candidate) {
      continue
    }
    if (seen.has(candidate)) {
      continue
    }
    seen.add(candidate)
    tokens.push(candidate)
  }
  // Always try session auth last so a stale cookie/?token= cannot block owners.
  tokens.push(null)
  return tokens
}

/**
 * Drop ?token= only when a durable auth path will still work after redirect.
 * `winningToken` is the candidate that successfully loaded the order.
 */
export function canStripOrderConfirmQueryToken(args: {
  tokenFromQuery?: string | null
  winningToken: string | null
  tokenFromCookie?: string | null
  /** True only when session customer_id matches order (API durable auth). */
  ownerByCustomerId: boolean
}): boolean {
  const {
    tokenFromQuery,
    winningToken,
    tokenFromCookie,
    ownerByCustomerId,
  } = args
  if (!tokenFromQuery) {
    return false
  }
  if (ownerByCustomerId) {
    return true
  }
  // Cookie is durable only when it was the token that actually authorized.
  return Boolean(tokenFromCookie && winningToken === tokenFromCookie)
}

export function remainingSearchParamsWithoutToken(
  searchParams: Record<string, string | string[] | undefined>
): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "token" || value === undefined) {
      continue
    }
    if (Array.isArray(value)) {
      for (const entry of value) {
        params.append(key, entry)
      }
      continue
    }
    params.set(key, value)
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ""
}
