// @ts-check
import { fileURLToPath } from "node:url"

import node from "@astrojs/node"
import react from "@astrojs/react"
import { defineConfig, memoryCache } from "astro/config"

import { useServerProxy } from "./integrations/use-server-proxy.mjs"

const src = (path) => fileURLToPath(new URL(`./src/${path}`, import.meta.url))

const SITE = (process.env.PUBLIC_BASE_URL || "http://localhost:8000").replace(
  /\/$/,
  ""
)
const { hostname, protocol } = new URL(SITE)

export default defineConfig({
  site: SITE,
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
  // Middleware 301-redirects trailing slashes to the canonical URL.
  trailingSlash: "ignore",
  compressHTML: true,
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
  build: {
    // Small pages: inline the critical CSS instead of a render-blocking request.
    inlineStylesheets: "auto",
  },
  security: {
    checkOrigin: true,
    // Trust forwarded hosts only when they are the shop's own address.
    // PUBLIC_BASE_URL is read at build time, so rebuild after changing it.
    allowedDomains: [
      { hostname, protocol: protocol.slice(0, -1) },
      { hostname: "localhost" },
      { hostname: "127.0.0.1" },
    ],
  },
  // Rendered HTML cache. Pages opt in with Astro.cache.set(); anything that sets
  // a cookie is never cached by the provider.
  cache: {
    provider: memoryCache({ max: 2000 }),
  },
  vite: {
    plugins: [useServerProxy({ srcDir: src("") })],
    resolve: {
      alias: {
        "@lib": src("lib"),
        "@modules": src("modules"),
        "@components": src("components"),
        "@layouts": src("layouts"),
      },
    },
    ssr: {
      noExternal: ["@medusajs/ui-preset"],
    },
  },
})
