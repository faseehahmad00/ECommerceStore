export const EMAIL_QUEUE_KEY = "store:email:queue"
export const EMAIL_DELAYED_KEY = "store:email:delayed"
export const EMAIL_PROCESSING_KEY = "store:email:processing"
export const EMAIL_DEAD_KEY = "store:email:dead"

export const EMAIL_MAX_ATTEMPTS = 8
export const EMAIL_DEAD_RETRY_AFTER_MS = 6 * 60 * 60 * 1000
export const EMAIL_DEAD_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000
export const EMAIL_STUCK_MS = 3 * 60 * 1000

export type QueuedEmail = {
  id: string
  to: string
  subject: string
  html: string
  text?: string
  attempts: number
  lastError?: string
  enqueuedAt: string
  notBefore?: number
  lastAttemptAt?: number
  claimedAt?: number
}

type RedisQueue = {
  lpush(key: string, value: string): Promise<unknown>
  rpop(key: string): Promise<string | null>
  llen(key: string): Promise<number>
  lrange(key: string, start: number, stop: number): Promise<string[]>
  lrem(key: string, count: number, value: string): Promise<number>
  zadd(key: string, score: number, value: string): Promise<unknown>
  zcard(key: string): Promise<number>
  zrange(
    key: string,
    start: number,
    stop: number,
    withScores?: "WITHSCORES"
  ): Promise<string[]>
  zrangebyscore(
    key: string,
    min: number | string,
    max: number | string,
    limitToken: "LIMIT",
    offset: number,
    count: number
  ): Promise<string[]>
  zrem(key: string, value: string): Promise<number>
}

export type EmailQueueCounts = {
  pending: number
  delayed: number
  processing: number
  dead: number
}

export type EmailQueueJobView = {
  id: string
  to: string
  subject: string
  attempts: number
  enqueuedAt: string
  lastError?: string
  lastAttemptAt?: number
  notBefore?: number
  state: "pending" | "delayed" | "processing" | "dead"
}

export type ClaimedEmail = {
  job: QueuedEmail
  raw: string
}

export function retryDelayMs(attempts: number): number {
  const step = Math.max(1, attempts)
  return Math.min(30_000 * 2 ** (step - 1), 60 * 60 * 1000)
}

export function isFinalEmailAttempt(attempts: number): boolean {
  return attempts >= EMAIL_MAX_ATTEMPTS
}

export function deadLetterAction(
  enqueuedAt: string,
  lastAttemptAt: number | undefined,
  now: number
): "drop" | "wait" | "revive" {
  const enqueued = Date.parse(enqueuedAt)
  if (!Number.isFinite(enqueued) || now - enqueued > EMAIL_DEAD_MAX_AGE_MS) {
    return "drop"
  }
  if (
    typeof lastAttemptAt === "number" &&
    now - lastAttemptAt < EMAIL_DEAD_RETRY_AFTER_MS
  ) {
    return "wait"
  }
  return "revive"
}

function parseQueuedEmail(raw: string): QueuedEmail | null {
  try {
    const job = JSON.parse(raw) as QueuedEmail
    if (!job?.id || !job.to || !job.subject || !job.html) {
      return null
    }
    return job
  } catch {
    return null
  }
}

export async function enqueueEmail(
  redis: RedisQueue,
  job: QueuedEmail
): Promise<void> {
  const raw = JSON.stringify(job)
  if (job.notBefore && job.notBefore > Date.now()) {
    await redis.zadd(EMAIL_DELAYED_KEY, job.notBefore, raw)
    return
  }
  await redis.lpush(EMAIL_QUEUE_KEY, raw)
}

async function promoteDue(redis: RedisQueue, now: number): Promise<void> {
  const due = await redis.zrangebyscore(
    EMAIL_DELAYED_KEY,
    0,
    now,
    "LIMIT",
    0,
    50
  )
  for (const raw of due) {
    const removed = await redis.zrem(EMAIL_DELAYED_KEY, raw)
    if (removed) {
      await redis.lpush(EMAIL_QUEUE_KEY, raw)
    }
  }
}

async function recoverStuck(redis: RedisQueue, now: number): Promise<void> {
  const processing = await redis.lrange(EMAIL_PROCESSING_KEY, 0, 50)
  for (const raw of processing) {
    const job = parseQueuedEmail(raw)
    const claimedAt = job?.claimedAt ?? 0
    if (job && now - claimedAt < EMAIL_STUCK_MS) {
      continue
    }
    const removed = await redis.lrem(EMAIL_PROCESSING_KEY, 1, raw)
    if (!removed) {
      continue
    }
    if (!job) {
      continue
    }
    const rest: QueuedEmail = { ...job, claimedAt: undefined }
    await redis.lpush(EMAIL_QUEUE_KEY, JSON.stringify(rest))
  }
}

async function reviveDead(redis: RedisQueue, now: number): Promise<void> {
  const dead = await redis.lrange(EMAIL_DEAD_KEY, 0, 50)
  for (const raw of dead) {
    const job = parseQueuedEmail(raw)
    const action = job
      ? deadLetterAction(job.enqueuedAt, job.lastAttemptAt, now)
      : "drop"
    if (action === "wait") {
      continue
    }
    const removed = await redis.lrem(EMAIL_DEAD_KEY, 1, raw)
    if (!removed || !job || action === "drop") {
      continue
    }
    const revived: QueuedEmail = {
      ...job,
      attempts: 0,
      claimedAt: undefined,
      lastAttemptAt: now,
    }
    await redis.lpush(EMAIL_QUEUE_KEY, JSON.stringify(revived))
  }
}

export async function takeQueuedEmails(
  redis: RedisQueue,
  limit: number,
  now = Date.now()
): Promise<ClaimedEmail[]> {
  await recoverStuck(redis, now)
  await promoteDue(redis, now)
  await reviveDead(redis, now)

  const claimed: ClaimedEmail[] = []
  for (let index = 0; index < limit; index++) {
    const raw = await redis.rpop(EMAIL_QUEUE_KEY)
    if (!raw) {
      break
    }
    const job = parseQueuedEmail(raw)
    if (!job) {
      continue
    }
    if (job.notBefore && job.notBefore > now) {
      await redis.zadd(EMAIL_DELAYED_KEY, job.notBefore, raw)
      continue
    }
    const claimedJob: QueuedEmail = { ...job, claimedAt: now }
    const encoded = JSON.stringify(claimedJob)
    await redis.lpush(EMAIL_PROCESSING_KEY, encoded)
    claimed.push({ job: claimedJob, raw: encoded })
  }
  return claimed
}

export async function completeQueuedEmail(
  redis: RedisQueue,
  claimed: ClaimedEmail
): Promise<void> {
  await redis.lrem(EMAIL_PROCESSING_KEY, 1, claimed.raw)
}

export async function deferQueuedEmail(
  redis: RedisQueue,
  claimed: ClaimedEmail,
  error: string,
  now = Date.now()
): Promise<"delayed" | "dead"> {
  await redis.lrem(EMAIL_PROCESSING_KEY, 1, claimed.raw)
  const next: QueuedEmail = {
    ...claimed.job,
    claimedAt: undefined,
    attempts: claimed.job.attempts + 1,
    lastError: error.slice(0, 500),
    lastAttemptAt: now,
  }
  if (isFinalEmailAttempt(next.attempts)) {
    await redis.lpush(EMAIL_DEAD_KEY, JSON.stringify(next))
    return "dead"
  }
  await redis.zadd(
    EMAIL_DELAYED_KEY,
    now + retryDelayMs(next.attempts),
    JSON.stringify(next)
  )
  return "delayed"
}

function toJobView(
  job: QueuedEmail,
  state: EmailQueueJobView["state"]
): EmailQueueJobView {
  return {
    id: job.id,
    to: job.to,
    subject: job.subject,
    attempts: job.attempts,
    enqueuedAt: job.enqueuedAt,
    lastError: job.lastError,
    lastAttemptAt: job.lastAttemptAt,
    notBefore: job.notBefore,
    state,
  }
}

export async function getEmailQueueCounts(
  redis: RedisQueue
): Promise<EmailQueueCounts> {
  const [pending, delayed, processing, dead] = await Promise.all([
    redis.llen(EMAIL_QUEUE_KEY),
    redis.zcard(EMAIL_DELAYED_KEY),
    redis.llen(EMAIL_PROCESSING_KEY),
    redis.llen(EMAIL_DEAD_KEY),
  ])
  return { pending, delayed, processing, dead }
}

export async function listEmailQueueJobs(
  redis: RedisQueue,
  limit = 50
): Promise<{ counts: EmailQueueCounts; jobs: EmailQueueJobView[] }> {
  const take = Math.max(1, Math.min(limit, 100))
  const counts = await getEmailQueueCounts(redis)
  const jobs: EmailQueueJobView[] = []

  const deadRaw = await redis.lrange(EMAIL_DEAD_KEY, 0, take - 1)
  for (const raw of deadRaw) {
    const job = parseQueuedEmail(raw)
    if (job) {
      jobs.push(toJobView(job, "dead"))
    }
  }

  if (jobs.length < take) {
    const processingRaw = await redis.lrange(
      EMAIL_PROCESSING_KEY,
      0,
      take - jobs.length - 1
    )
    for (const raw of processingRaw) {
      const job = parseQueuedEmail(raw)
      if (job) {
        jobs.push(toJobView(job, "processing"))
      }
    }
  }

  if (jobs.length < take) {
    const delayedRaw = await redis.zrange(
      EMAIL_DELAYED_KEY,
      0,
      take - jobs.length - 1
    )
    for (const raw of delayedRaw) {
      const job = parseQueuedEmail(raw)
      if (job) {
        jobs.push(toJobView(job, "delayed"))
      }
    }
  }

  if (jobs.length < take) {
    const pendingRaw = await redis.lrange(
      EMAIL_QUEUE_KEY,
      0,
      take - jobs.length - 1
    )
    for (const raw of pendingRaw) {
      const job = parseQueuedEmail(raw)
      if (job) {
        jobs.push(toJobView(job, "pending"))
      }
    }
  }

  return { counts, jobs }
}

/**
 * Move a dead-letter job (or all dead jobs) back onto the ready queue for
 * immediate retry. Returns how many jobs were requeued.
 */
export async function requeueDeadEmails(
  redis: RedisQueue,
  jobId?: string
): Promise<number> {
  const rawItems = await redis.lrange(EMAIL_DEAD_KEY, 0, -1)
  let moved = 0
  for (const raw of rawItems) {
    const job = parseQueuedEmail(raw)
    if (!job) {
      await redis.lrem(EMAIL_DEAD_KEY, 1, raw)
      continue
    }
    if (jobId && job.id !== jobId) {
      continue
    }
    const removed = await redis.lrem(EMAIL_DEAD_KEY, 1, raw)
    if (!removed) {
      continue
    }
    const revived: QueuedEmail = {
      ...job,
      attempts: 0,
      claimedAt: undefined,
      notBefore: undefined,
      lastAttemptAt: Date.now(),
    }
    await redis.lpush(EMAIL_QUEUE_KEY, JSON.stringify(revived))
    moved += 1
    if (jobId) {
      break
    }
  }
  return moved
}
