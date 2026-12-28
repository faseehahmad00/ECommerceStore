import { createAttemptCounter } from "../attempt-counter"
import { clientIp } from "../client-ip"

class FakeRedis {
  store = new Map<string, { value: number; expireAt: number | null }>()
  time = 0
  fail = false

  private live(key: string) {
    const entry = this.store.get(key)
    if (entry && entry.expireAt !== null && entry.expireAt <= this.time) {
      this.store.delete(key)
      return undefined
    }
    return entry
  }

  multi() {
    const ops: Array<() => [null, number]> = []
    const chain = {
      incr: (key: string) => {
        ops.push(() => {
          const entry = this.live(key) ?? { value: 0, expireAt: null }
          entry.value += 1
          this.store.set(key, entry)
          return [null, entry.value]
        })
        return chain
      },
      pttl: (key: string) => {
        ops.push(() => {
          const entry = this.live(key)
          if (!entry) return [null, -2]
          if (entry.expireAt === null) return [null, -1]
          return [null, entry.expireAt - this.time]
        })
        return chain
      },
      exec: async () => {
        if (this.fail) throw new Error("redis down")
        return ops.map((op) => op())
      },
    }
    return chain
  }

  async pexpire(key: string, ms: number) {
    const entry = this.live(key)
    if (entry) entry.expireAt = this.time + ms
    return 1
  }

  async del(key: string) {
    if (this.fail) throw new Error("redis down")
    this.store.delete(key)
    return 1
  }
}

describe("createAttemptCounter", () => {
  it("counts in Redis within one window and starts a new one after it", async () => {
    const redis = new FakeRedis()
    const counter = createAttemptCounter({
      prefix: "t:",
      windowMs: 1000,
      redis: () => redis as never,
      now: () => redis.time,
    })

    expect(await counter.attempt("a")).toEqual({ count: 1, resetInMs: 1000 })
    redis.time = 400
    expect(await counter.attempt("a")).toEqual({ count: 2, resetInMs: 600 })
    expect(redis.store.has("t:a")).toBe(true)

    redis.time = 1000
    expect((await counter.attempt("a")).count).toBe(1)
  })

  it("keeps separate counts per key and clears one", async () => {
    const redis = new FakeRedis()
    const counter = createAttemptCounter({
      prefix: "t:",
      windowMs: 1000,
      redis: () => redis as never,
    })
    await counter.attempt("a")
    await counter.attempt("a")
    await counter.attempt("b")
    await counter.clear("a")
    expect((await counter.attempt("a")).count).toBe(1)
    expect((await counter.attempt("b")).count).toBe(2)
  })

  it("falls back to memory when Redis fails or is not configured", async () => {
    let time = 0
    const redis = new FakeRedis()
    redis.fail = true
    const counter = createAttemptCounter({
      prefix: "t:",
      windowMs: 1000,
      redis: () => redis as never,
      now: () => time,
    })
    expect((await counter.attempt("a")).count).toBe(1)
    expect((await counter.attempt("a")).count).toBe(2)
    time = 1000
    expect((await counter.attempt("a")).count).toBe(1)

    const noRedis = createAttemptCounter({
      prefix: "t:",
      windowMs: 1000,
      redis: () => null,
    })
    expect((await noRedis.attempt("x")).count).toBe(1)
    expect((await noRedis.attempt("x")).count).toBe(2)
    await noRedis.clear("x")
    expect((await noRedis.attempt("x")).count).toBe(1)
  })
})

describe("clientIp", () => {
  it("uses Cloudflare's cf-connecting-ip", () => {
    expect(
      clientIp({
        headers: { "cf-connecting-ip": " 203.0.113.9 ", "x-forwarded-for": "1.1.1.1" },
        ip: "10.0.0.2",
      })
    ).toBe("203.0.113.9")
  })

  it("ignores a client-supplied X-Forwarded-For", () => {
    expect(
      clientIp({ headers: { "x-forwarded-for": "6.6.6.6" }, ip: "10.0.0.2" })
    ).toBe("10.0.0.2")
  })

  it("falls back to unknown without any address", () => {
    expect(clientIp({ headers: {} })).toBe("unknown")
  })
})
