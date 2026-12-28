import path from "path"
import { loadEnv, defineConfig } from "@medusajs/framework/utils"

// Production starts from this app, including the compiled copy under .medusa/server.
const backendRoot = __dirname.replace(/[/\\]\.medusa[/\\]server$/, "")

// Settings live in the .env file of the main folder. An optional
// apps/backend/.env wins, and real environment variables win over both.
const environment = process.env.NODE_ENV || "development"
loadEnv(environment, backendRoot)
loadEnv(environment, path.join(backendRoot, "../.."))

const trimSlash = (value: string) => value.replace(/\/+$/, "")
const storefrontUrl = trimSlash(process.env.STOREFRONT_URL || "http://localhost:8000")
const backendUrl = trimSlash(process.env.BACKEND_URL || "http://localhost:9000")
const isHttps = backendUrl.startsWith("https://")

// Docker sets these two. In development they follow from the main .env file.
const databaseUrl =
  process.env.DATABASE_URL ||
  `postgres://store:${process.env.POSTGRES_PASSWORD}@localhost:${process.env.POSTGRES_PORT || 5432}/store`
if (!process.env.REDIS_URL && process.env.REDIS_PORT) {
  process.env.REDIS_URL = `redis://localhost:${process.env.REDIS_PORT}`
}

// Fail fast on weak shared secrets unless:
// - `medusa build` (Docker image builds have no secrets yet; entrypoint validates at start)
// - Jest (`JEST_WORKER_ID` / `TEST_TYPE`)
const isMedusaBuild = process.argv.includes("build")
const isJest = Boolean(process.env.JEST_WORKER_ID || process.env.TEST_TYPE)
if (!isMedusaBuild && !isJest) {
  require(path.join(backendRoot, "../../scripts/validate-shared-secrets.js"))
}

const redisUrl = process.env.REDIS_URL

function redisModules() {
  if (!redisUrl) {
    return []
  }

  return [
    {
      resolve: "@medusajs/medusa/cache-redis",
      options: { redisUrl },
    },
    {
      resolve: "@medusajs/medusa/event-bus-redis",
      options: {
        redisUrl,
        workerOptions: { concurrency: 1 },
        jobOptions: {
          attempts: 5,
          backoff: { type: "exponential", delay: 10000 },
        },
      },
    },
    {
      resolve: "@medusajs/medusa/workflow-engine-redis",
      options: {
        redis: { redisUrl },
      },
    },
    {
      resolve: "@medusajs/medusa/locking",
      options: {
        providers: [
          {
            id: "locking-redis",
            resolve: "@medusajs/medusa/locking-redis",
            is_default: true,
            options: { redisUrl },
          },
        ],
      },
    },
  ]
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl,
    ...(redisUrl ? { redisUrl } : {}),
    http: {
      storeCors: process.env.STORE_CORS || storefrontUrl,
      adminCors: process.env.ADMIN_CORS || backendUrl,
      authCors: process.env.AUTH_CORS || `${storefrontUrl},${backendUrl}`,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
    // Medusa's production cookies need HTTPS. Without it (a trial on this
    // computer) nobody could sign in to the admin.
    ...(isHttps ? {} : { cookieOptions: { secure: false, sameSite: "lax" as const } }),
  },
  modules: [
    ...redisModules(),
    {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/file-local",
            id: "local",
            options: {
              upload_dir: path.join(backendRoot, "static"),
              backend_url: `${backendUrl}/static`,
            },
          },
        ],
      },
    },
    {
      resolve: "./src/modules/storefront-settings",
    },
    {
      resolve: "./src/modules/smtp",
    },
    {
      resolve: "./src/modules/postex",
    },
    {
      resolve: "./src/modules/insights",
    },
    {
      resolve: "./src/modules/product-review",
    },
    {
      resolve: "./src/modules/social-media",
    },
    {
      // feed → local (admin activity). email → our SMTP settings (Admin → Email).
      // Never leave email on local/Cloud — all transactional mail uses SMTP.
      resolve: "@medusajs/medusa/notification",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/notification-local",
            id: "local",
            options: {
              channels: ["feed"],
            },
          },
          {
            resolve: "./src/modules/smtp-notification",
            id: "smtp",
            options: {
              channels: ["email"],
            },
          },
        ],
      },
    },
  ],
})
