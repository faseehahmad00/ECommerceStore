import { storefrontUrl } from "./store-profile"
type Logger = {
  info: (msg: string) => void
  warn: (msg: string) => void
  error: (msg: string) => void
}

export type StorefrontRevalidateBody = {
  tags?: string[]
  paths?: string[]
  product_ids?: string[]
}

/** Asks the storefront to drop cached pages and data for the given tags/products. */
export async function revalidateStorefront(
  logger: Logger,
  reason: string,
  body: StorefrontRevalidateBody
) {
  const url = process.env.STOREFRONT_REVALIDATE_URL || `${storefrontUrl()}/api/revalidate`
  const secret = process.env.REVALIDATE_SECRET

  if (!secret) {
    logger.warn(
      `Skipping storefront revalidation (${reason}); REVALIDATE_SECRET is not set`
    )
    return
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    })

    if (!response.ok) {
      const text = await response.text().catch(() => "")
      logger.error(
        `Storefront revalidation failed (${reason}): ${response.status} ${text}`
      )
      return
    }

    logger.info(`Storefront revalidated after ${reason}`)
  } catch (error) {
    logger.error(
      `Storefront revalidation error (${reason}): ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }
}
