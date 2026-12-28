/**
 * Browser side of server functions: called by the stubs the use-server-proxy
 * Vite plugin generates for "use server" modules.
 */
import { NotFoundSignal, RedirectSignal } from "@lib/router/signals"
import { encodeArgs } from "./codec"

type RpcResponse =
  | { ok: true; data: unknown }
  | { ok: false; redirect: string }
  | { ok: false; notFound: true }
  | { ok: false; error: string }

export async function callServer(module: string, fn: string, args: unknown[]) {
  const body = encodeArgs(module, fn, args)
  const response = await fetch("/api/rpc", {
    method: "POST",
    body,
    credentials: "same-origin",
    headers: { "x-store-rpc": "1" },
  })

  let payload: RpcResponse
  try {
    payload = (await response.json()) as RpcResponse
  } catch {
    throw new Error("Something went wrong. Please try again.")
  }

  if (payload.ok) return payload.data
  if ("redirect" in payload) {
    window.location.assign(payload.redirect)
    throw new RedirectSignal(payload.redirect)
  }
  if ("notFound" in payload) throw new NotFoundSignal()
  throw new Error(payload.error || "Something went wrong. Please try again.")
}
