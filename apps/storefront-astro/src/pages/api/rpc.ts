import type { APIRoute } from "astro"

import { decodeArgs } from "@lib/rpc/codec"
import { isNotFoundSignal, isRedirectSignal } from "@lib/router/signals"
import { markPrivateRender } from "@lib/server/request-context"

/**
 * Server-function endpoint. Only modules that start with "use server" (marked
 * at build time with __STORE_SERVER_MODULE__) can be called, and only their
 * exported functions.
 */
const modules = import.meta.glob<Record<string, unknown>>("../../lib/data/*.ts")

const MAX_BODY = 2 * 1024 * 1024

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "private, no-store",
    },
  })

export const POST: APIRoute = async (context) => {
  markPrivateRender(context)
  const { request } = context

  // Same-origin only (in addition to Astro's checkOrigin for form posts).
  const site = request.headers.get("sec-fetch-site")
  if (site && site !== "same-origin") {
    return json({ ok: false, error: "Forbidden" }, 403)
  }
  if (request.headers.get("x-store-rpc") !== "1") {
    return json({ ok: false, error: "Forbidden" }, 403)
  }
  const length = Number(request.headers.get("content-length") || 0)
  if (length > MAX_BODY) {
    return json({ ok: false, error: "Request too large" }, 413)
  }

  let call: Awaited<ReturnType<typeof decodeArgs>>
  try {
    call = await decodeArgs(await request.formData())
  } catch {
    return json({ ok: false, error: "Malformed request" }, 400)
  }

  const loader = modules[`../../${call.module}.ts`]
  if (!loader || !/^lib\/data\/[a-z0-9-]+$/.test(call.module)) {
    return json({ ok: false, error: "Unknown function" }, 404)
  }

  const mod = await loader()
  const fn = mod[call.fn]
  if (
    mod.__STORE_SERVER_MODULE__ !== call.module ||
    call.fn.startsWith("__") ||
    typeof fn !== "function"
  ) {
    return json({ ok: false, error: "Unknown function" }, 404)
  }

  try {
    const data = await (fn as (...args: unknown[]) => unknown)(...call.args)
    return json({ ok: true, data: data ?? null })
  } catch (error) {
    if (isRedirectSignal(error)) {
      return json({ ok: false, redirect: error.url })
    }
    if (isNotFoundSignal(error)) {
      return json({ ok: false, notFound: true })
    }
    console.error(`[rpc] ${call.module}.${call.fn} failed`, error)
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Something went wrong. Please try again."
    return json({ ok: false, error: message }, 200)
  }
}
