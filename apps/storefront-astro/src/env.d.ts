/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_MEDUSA_BACKEND_URL?: string
  readonly PUBLIC_MEDUSA_PUBLISHABLE_KEY?: string
  readonly PUBLIC_DEFAULT_REGION?: string
  readonly PUBLIC_BASE_URL?: string
  readonly PUBLIC_STRIPE_KEY?: string
  readonly PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY?: string
  readonly PUBLIC_MEDUSA_PAYMENTS_ACCOUNT_ID?: string
  readonly PUBLIC_ADYEN_CLIENT_KEY?: string
  readonly PUBLIC_ADYEN_ENVIRONMENT?: string
  readonly PUBLIC_GOOGLE_SITE_VERIFICATION?: string
  readonly PUBLIC_BING_SITE_VERIFICATION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare namespace App {
  interface Locals {
    locale?: import("@lib/router/locale").SiteLocale
    /** Path the visitor requested, before the Urdu rewrite. */
    originalPathname?: string
  }
}

/**
 * Data loaders pass `next: { tags, revalidate }` to sdk.client.fetch; the
 * wrapper in lib/config.ts turns it into the in-memory data cache.
 */
interface RequestInit {
  next?: { tags?: string[]; revalidate?: number | false }
}
