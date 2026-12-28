import {
  setStoreConfig,
  storeConfig,
  type StoreConfig,
} from "@lib/store-config"
import { normalizeStorefrontSettings } from "@lib/store-config/config"

/** How long saved changes may take to show when the backend cannot notify us. */
const TTL_MS = 30_000
/** Wait less after a failure, so the shop recovers soon after the backend. */
const RETRY_MS = 3_000
const KEY = "__storeConfigState__"

type State = { loaded: boolean; nextRead: number; running?: Promise<void> }
const holder = globalThis as unknown as Record<string, State | undefined>
const state: State = (holder[KEY] ??= { loaded: false, nextRead: 0 })

const trimSlash = (value: string) => value.replace(/\/+$/, "")

/** Public address of the shop, e.g. https://shop.example.com. */
export const siteUrl = () =>
  trimSlash(
    process.env.PUBLIC_BASE_URL || import.meta.env.PUBLIC_BASE_URL || "http://localhost:8000"
  )

/** Address of the Medusa server as this process reaches it. */
export const backendUrl = () => {
  const configured =
    process.env.MEDUSA_BACKEND_INTERNAL_URL || import.meta.env.PUBLIC_MEDUSA_BACKEND_URL || ""
  return trimSlash(/^https?:/.test(configured) ? configured : "http://127.0.0.1:9000")
}

async function read() {
  try {
    const response = await fetch(`${backendUrl()}/storefront-config`, {
      signal: AbortSignal.timeout(5_000),
    })
    if (!response.ok) throw new Error(`status ${response.status}`)
    const body = (await response.json()) as Partial<StoreConfig>
    const country = (body.country || "us").toLowerCase()
    setStoreConfig({
      settings: normalizeStorefrontSettings(body.settings),
      publishable_key:
        body.publishable_key || process.env.PUBLIC_MEDUSA_PUBLISHABLE_KEY || null,
      country,
      currency: (body.currency || "usd").toLowerCase(),
      countries: body.countries?.length ? body.countries : [country],
      site_url: siteUrl(),
    })
    state.loaded = true
    state.nextRead = Date.now() + TTL_MS
  } catch (error) {
    // Keep serving the last known settings; before the first read, the defaults.
    if (!state.loaded) setStoreConfig({ ...storeConfig(), site_url: siteUrl() })
    state.nextRead = Date.now() + RETRY_MS
    console.error("[store-config] could not read the store settings:", String(error))
  }
}

/**
 * Called for every request. The first one waits for the settings; later ones
 * use what is there while a refresh runs in the background.
 */
export async function ensureStoreConfig() {
  if (Date.now() < state.nextRead) return
  state.running ??= read().finally(() => {
    state.running = undefined
  })
  if (!state.loaded) await state.running
}

/** The settings were saved in the admin: read them again now. */
export async function refreshStoreConfig() {
  await state.running
  state.nextRead = 0
  await read()
}

/** False until the backend has answered once. */
export const storeConfigLoaded = () => state.loaded
