/**
 * In-memory cache for public Medusa reads (catalogue, categories, regions...).
 *
 * - Entries expire after `ttl` seconds and are tagged for targeted purges.
 * - Concurrent identical requests share one backend call.
 * - When the backend fails, the last good value is served (stale-if-error), so a
 *   short backend hiccup no longer turns into an error page or a 404.
 */
type Entry = {
  value: unknown
  expires: number
  /** Keep stale values around this long for stale-if-error. */
  staleUntil: number
  tags: Set<string>
}

const MAX_ENTRIES = 5000
const STALE_IF_ERROR_SECONDS = 60 * 60 * 24

const KEY = "__storeDataCache__"
type CacheState = { entries: Map<string, Entry>; inflight: Map<string, Promise<unknown>> }
const state: CacheState =
  ((globalThis as Record<string, unknown>)[KEY] as CacheState | undefined) ??
  ((globalThis as Record<string, unknown>)[KEY] = {
    entries: new Map(),
    inflight: new Map(),
  } satisfies CacheState) as CacheState

const now = () => Date.now()

function evict() {
  if (state.entries.size <= MAX_ENTRIES) return
  // Map keeps insertion order: drop the oldest tenth.
  const drop = Math.ceil(MAX_ENTRIES / 10)
  let i = 0
  for (const key of state.entries.keys()) {
    state.entries.delete(key)
    if (++i >= drop) break
  }
}

export async function cached<T>(
  key: string,
  options: { ttl: number; tags?: string[] },
  load: () => Promise<T>
): Promise<T> {
  const entry = state.entries.get(key)
  if (entry && entry.expires > now()) {
    return entry.value as T
  }

  const running = state.inflight.get(key)
  if (running) return running as Promise<T>

  const promise = (async () => {
    try {
      const value = await load()
      state.entries.delete(key)
      state.entries.set(key, {
        value,
        expires: now() + options.ttl * 1000,
        staleUntil: now() + (options.ttl + STALE_IF_ERROR_SECONDS) * 1000,
        tags: new Set(options.tags ?? []),
      })
      evict()
      return value
    } catch (error) {
      if (entry && entry.staleUntil > now() && isTransient(error)) {
        return entry.value as T
      }
      throw error
    } finally {
      state.inflight.delete(key)
    }
  })()

  state.inflight.set(key, promise)
  return promise
}

/** 4xx answers are real answers (e.g. not found); everything else is transient. */
function isTransient(error: unknown) {
  const status = (error as { status?: number } | null)?.status
  return !(typeof status === "number" && status >= 400 && status < 500)
}

export function invalidateDataTags(tags: string[]) {
  const wanted = new Set(tags)
  for (const [key, entry] of state.entries) {
    for (const tag of entry.tags) {
      if (wanted.has(tag)) {
        state.entries.delete(key)
        break
      }
    }
  }
}

export function clearDataCache() {
  state.entries.clear()
}
