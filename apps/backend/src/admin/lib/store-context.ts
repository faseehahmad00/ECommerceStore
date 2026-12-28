import { createElement, useEffect, useState, type ComponentType } from "react"
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from "../../modules/storefront-settings/config"

/** What the admin pages need to know about the store, from Store Front Assets. */
export type StoreContext = {
  settings: StorefrontSettings
  storefront_url: string
  country: string
  currency: string
  /** Number style, such as en-GB. */
  number_locale: string
}

let current: StoreContext = {
  settings: DEFAULT_STOREFRONT_SETTINGS,
  storefront_url: "",
  country: "us",
  currency: "usd",
  number_locale: "en-US",
}
let pending: Promise<StoreContext> | null = null

/** The store as last loaded. Pages wait for `useStoreContext` before they use it. */
export const storeContext = () => current

export function setStoreContext(next: StoreContext) {
  current = next
  pending = Promise.resolve(next)
}

export function loadStoreContext(): Promise<StoreContext> {
  pending ??= fetch("/admin/store-front-assets", { credentials: "include" })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Could not load the store details")
      }
      return response.json() as Promise<StoreContext>
    })
    .then((body) => (current = body))
    .catch((error) => {
      pending = null
      throw error
    })
  return pending
}

/** True once the store's currency, time zone and logos are known. */
export function useStoreContext(): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let active = true
    // Without the details the pages still work, in the default style.
    void loadStoreContext()
      .catch(() => undefined)
      .then(() => active && setReady(true))
    return () => {
      active = false
    }
  }, [])
  return ready
}

/** Draws a page or widget once the store's details are there. */
export function withStore<P extends object>(Page: ComponentType<P>) {
  return function WithStore(props: P) {
    return useStoreContext() ? createElement(Page, props) : null
  }
}

export const storeTimezone = () => current.settings.locale.timezone

/** Today in the store's time zone, YYYY-MM-DD. */
export const storeToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: storeTimezone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())

/** An amount in the store's currency. Whole amounts have no decimals. */
export function fmtMoney(value: number, options: Intl.NumberFormatOptions = {}) {
  const amount = value || 0
  return new Intl.NumberFormat(current.number_locale, {
    style: "currency",
    currency: current.currency.toUpperCase(),
    ...(Number.isInteger(amount) ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}),
    ...options,
  }).format(amount)
}

export const fmtMoneyCompact = (value: number) =>
  Math.abs(value || 0) < 1000
    ? fmtMoney(value)
    : fmtMoney(value, { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 })
