/**
 * Cookie and header access for the data layer, in the call shape it already
 * used (`(await cookies()).get(name)?.value`, `.set(name, value, options)`).
 */
import { getRequestStore, requireRequestStore } from "./request-store"

type CookieOptions = {
  maxAge?: number
  expires?: Date
  httpOnly?: boolean
  sameSite?: "lax" | "strict" | "none"
  secure?: boolean
  path?: string
  domain?: string
}

export type CookieJar = {
  get(name: string): { name: string; value: string } | undefined
  has(name: string): boolean
  set(name: string, value: string, options?: CookieOptions): void
  delete(name: string): void
}

export async function cookies(): Promise<CookieJar> {
  const store = requireRequestStore()
  const jar = store.cookies
  return {
    get(name) {
      // Public renders are cached for everyone: they must not see any cookie.
      if (store.publicRender) return undefined
      const value = jar.get(name)?.value
      return value === undefined ? undefined : { name, value }
    },
    has(name) {
      return !store.publicRender && jar.has(name)
    },
    set(name, value, options = {}) {
      if (options.maxAge !== undefined && options.maxAge <= 0) {
        jar.delete(name, { path: options.path ?? "/" })
        return
      }
      jar.set(name, value, {
        path: "/",
        ...options,
      })
    },
    delete(name) {
      jar.delete(name, { path: "/" })
    },
  }
}

export async function headers(): Promise<Headers> {
  return getRequestStore()?.request.headers ?? new Headers()
}
