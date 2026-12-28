import type { APIContext, APIRoute } from "astro"

/**
 * Minimal stand-ins for next/server so the ported route handlers keep their
 * shape. NextResponse is a plain Response with the two helpers the handlers use.
 */
export type NextRequest = Request & { nextUrl: URL }

export class NextResponse extends Response {
  static json(body: unknown, init?: ResponseInit) {
    const headers = new Headers(init?.headers)
    if (!headers.has("content-type")) headers.set("content-type", "application/json")
    return new Response(JSON.stringify(body), { ...init, headers })
  }

  static redirect(url: string | URL, init?: number | ResponseInit) {
    const status = typeof init === "number" ? init : init?.status ?? 307
    const headers = new Headers(typeof init === "object" ? init.headers : undefined)
    headers.set("Location", String(url))
    return new Response(null, { status, headers })
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type NextHandler = (request: NextRequest, context: { params: Promise<any> }) => Response | Promise<Response>

/** Wraps a Next.js App Router handler as an Astro endpoint. */
export const adapt =
  (handler: NextHandler): APIRoute =>
  (context: APIContext) => {
    const request = context.request as NextRequest
    if (!("nextUrl" in request)) {
      Object.defineProperty(request, "nextUrl", { value: new URL(context.url) })
    }
    return handler(request, { params: Promise.resolve(context.params) })
  }
