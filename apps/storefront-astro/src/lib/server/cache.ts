/**
 * Cache invalidation for the data layer: purges the in-memory data cache and the
 * rendered-page cache (Astro route cache) by tag or path.
 */
import { invalidateDataTags } from "./data-cache"
import { getRequestStore } from "./request-store"

type RouteCache = {
  invalidate(input: { tags?: string | string[]; path?: string }): Promise<void>
}

const ROUTE_CACHE_KEY = "__storeRouteCache__"

/** Remember the route cache so background jobs (webhooks) can purge it too. */
export function registerRouteCache(cache: RouteCache | undefined) {
  if (cache && (cache as { enabled?: boolean }).enabled !== false) {
    ;(globalThis as Record<string, unknown>)[ROUTE_CACHE_KEY] = cache
  }
}

const routeCache = () =>
  (globalThis as Record<string, unknown>)[ROUTE_CACHE_KEY] as RouteCache | undefined

export function revalidateTag(tag: string, _profile?: unknown) {
  invalidateDataTags([tag])
  void routeCache()
    ?.invalidate({ tags: [tag] })
    .catch(() => {})
}

export function revalidatePath(path: string) {
  void routeCache()
    ?.invalidate({ path })
    .catch(() => {})
}

/** Run work after the response is sent (replacement for next/server `after`). */
export function after(task: (() => unknown) | Promise<unknown>) {
  const run = async () => {
    try {
      await (typeof task === "function" ? task() : task)
    } catch (error) {
      console.error("[after] background task failed", error)
    }
  }
  const promise = new Promise<void>((resolve) => setImmediate(() => run().then(resolve)))
  getRequestStore()?.pending.push(promise)
}
