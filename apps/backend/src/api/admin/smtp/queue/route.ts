import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import {
  listEmailQueueJobs,
  requeueDeadEmails,
} from "../../../../lib/email-queue"
import { getRedis } from "../../../../lib/redis"
import { SMTP_MODULE } from "../../../../modules/smtp"
import type SmtpModuleService from "../../../../modules/smtp/service"

export async function GET(
  _req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const redis = getRedis()
  if (!redis) {
    res.json({
      redis: false,
      counts: { pending: 0, delayed: 0, processing: 0, dead: 0 },
      jobs: [],
    })
    return
  }

  const { counts, jobs } = await listEmailQueueJobs(redis, 50)
  res.json({ redis: true, counts, jobs })
}

export async function POST(
  req: AuthenticatedMedusaRequest<{ id?: string; all?: boolean }>,
  res: MedusaResponse
) {
  const redis = getRedis()
  if (!redis) {
    res.status(503).json({ message: "Redis is not configured" })
    return
  }

  const body = (req.body || {}) as { id?: string; all?: boolean }
  const jobId = typeof body.id === "string" ? body.id.trim() : ""
  if (!jobId && !body.all) {
    res.status(400).json({
      message: "Pass { id } to retry one dead email, or { all: true }",
    })
    return
  }

  const requeued = await requeueDeadEmails(redis, jobId || undefined)
  const smtp: SmtpModuleService = req.scope.resolve(SMTP_MODULE)
  const stats = await smtp.processEmailQueue(Math.max(5, requeued))

  res.json({
    requeued,
    drain: stats,
  })
}
