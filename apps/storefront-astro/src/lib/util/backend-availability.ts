/** True when Medusa / network failed in a way that should not become a hard 404 or 500. */
export function isTransientBackendError(error: unknown): boolean {
  if (!error) {
    return false
  }
  const status = (error as { status?: unknown }).status
  if (typeof status === "number") {
    // 4xx is a real answer from the backend (bad input, not found, auth).
    return status >= 500 || status === 408 || status === 429
  }
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === "string"
        ? error
        : String(error)
  return /fetch failed|econnrefused|etimedout|econnreset|enotfound|socket|network|503|502|504|gateway|temporarily unavailable|aborted|timeout/i.test(
    message
  )
}
