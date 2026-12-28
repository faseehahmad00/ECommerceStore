/**
 * Control-flow signals thrown by data functions and caught by Astro pages,
 * API routes and the RPC endpoint.
 */
export class RedirectSignal extends Error {
  readonly url: string
  readonly status: 301 | 302 | 303 | 307 | 308
  constructor(url: string, status: RedirectSignal["status"] = 303) {
    super(`Redirect to ${url}`)
    this.name = "RedirectSignal"
    this.url = url
    this.status = status
  }
}

export class NotFoundSignal extends Error {
  constructor() {
    super("Not found")
    this.name = "NotFoundSignal"
  }
}

export const isRedirectSignal = (error: unknown): error is RedirectSignal =>
  error instanceof RedirectSignal ||
  (typeof error === "object" &&
    error !== null &&
    (error as { name?: string }).name === "RedirectSignal")

export const isNotFoundSignal = (error: unknown): error is NotFoundSignal =>
  error instanceof NotFoundSignal ||
  (typeof error === "object" &&
    error !== null &&
    (error as { name?: string }).name === "NotFoundSignal")

/** Stop and send the visitor elsewhere. Works on the server and in islands. */
export function redirect(url: string, status?: RedirectSignal["status"]): never {
  if (typeof window !== "undefined") {
    window.location.assign(url)
  }
  throw new RedirectSignal(url, status)
}

/** Stop and render the 404 page with a 404 status. */
export function notFound(): never {
  throw new NotFoundSignal()
}

/** Re-throw control-flow signals so a broad catch does not swallow them. */
export function rethrowSignals(error: unknown) {
  if (isRedirectSignal(error) || isNotFoundSignal(error)) {
    throw error
  }
}
