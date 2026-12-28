import { storeConfig } from "@lib/store-config"

/** Public address of the shop, without a trailing slash. */
export const getBaseURL = () => storeConfig().site_url

/** Secure cookies need HTTPS; without it (a trial on this computer) some browsers drop them. */
export const secureCookies = () => getBaseURL().startsWith("https://")
