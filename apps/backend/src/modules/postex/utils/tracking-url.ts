export function postexTrackingUrl(trackingNumber: string): string {
  const tn = trackingNumber.trim()
  return `https://postex.pk/tracking?cn=${encodeURIComponent(tn)}`
}

/** Rewrite stored PostEx URLs that used the old /track/?cn= path. */
export function canonicalizePostexTrackingUrl(
  trackingNumber?: string | null,
  storedUrl?: string | null
): string | null {
  const tn = trackingNumber?.trim()
  if (tn) {
    return postexTrackingUrl(tn)
  }
  const url = storedUrl?.trim()
  if (!url) {
    return null
  }
  try {
    const parsed = new URL(url)
    if (
      parsed.hostname.replace(/^www\./, "") === "postex.pk" &&
      parsed.pathname.replace(/\/$/, "") === "/track"
    ) {
      const cn = parsed.searchParams.get("cn")
      if (cn) {
        return postexTrackingUrl(cn)
      }
    }
  } catch {
    // Keep non-URL strings as-is.
  }
  return url
}
