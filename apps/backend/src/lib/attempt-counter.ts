import type Redis from "ioredis"
import { getRedis } from "./redis"

export type AttemptCount = {
  /** Attempts in the current window, including this one. */
  count: number
  /** Milliseconds until the window ends. */
  resetInMs: number
}

type RedisLike = Pick<Redis, "multi" | "pexpire" | "del">

/**
 * Fixed-window attempt counter. Counts live in Redis when REDIS_URL is set, so
 * they survive a restart and are shared by every backend process. Without
 * Redis, or when a Redis call fails, it falls back to process memory, so a
 * Redis outage never blocks logins.
 */
export function createAttemptCounter(options: {
  prefix: string
  windowMs: number
  redis?: () => RedisLike | null
  now?: () => number
}) {
  const { prefix, windowMs } = options
  const redis = options.redis ?? getRedis
  const now = options.now ?? Date.now
  const memory = new Map<string, { count: number; resetAt: number }>()

  function memoryAttempt(key: string): AttemptCount {
    const time = now()
    if (memory.size > 10_000) {
      for (const [k, v] of memory) {
        if (v.resetAt <= time) memory.delete(k)
      }
    }
    let bucket = memory.get(key)
    if (!bucket || bucket.resetAt <= time) {
      bucket = { count: 0, resetAt: time + windowMs }
      memory.set(key, bucket)
    }
    bucket.count += 1
    return { count: bucket.count, resetInMs: bucket.resetAt - time }
  }

  async function attempt(key: string): Promise<AttemptCount> {
    const client = redis()
    if (client) {
      const redisKey = `${prefix}${key}`
      try {
        const replies = await client.multi().incr(redisKey).pttl(redisKey).exec()
        const count = Number(replies?.[0]?.[1])
        let ttl = Number(replies?.[1]?.[1])
        if (Number.isFinite(count) && count > 0) {
          // First attempt in the window (or a key left without expiry): start it.
          if (!(ttl > 0)) {
            await client.pexpire(redisKey, windowMs)
            ttl = windowMs
          }
          return { count, resetInMs: ttl }
        }
      } catch {
        // fall through to memory
      }
    }
    return memoryAttempt(key)
  }

  async function clear(key: string): Promise<void> {
    memory.delete(key)
    const client = redis()
    if (client) {
      try {
        await client.del(`${prefix}${key}`)
      } catch {
        // the window expires on its own
      }
    }
  }

  return { attempt, clear }
}
