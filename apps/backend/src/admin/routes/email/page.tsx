import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Button,
  Container,
  Heading,
  Input,
  Label,
  Switch,
  Text,
  toast,
} from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { Envelope } from "@medusajs/icons"

type SmtpSettings = {
  id: string
  host: string
  port: number
  username: string
  from_email: string
  from_name: string
  secure: boolean
  order_notification_email: string | null
  has_password: boolean
}

type FormState = {
  host: string
  port: string
  username: string
  password: string
  from_email: string
  from_name: string
  secure: boolean
  order_notification_email: string
}

type QueueCounts = {
  pending: number
  delayed: number
  processing: number
  dead: number
}

type QueueJob = {
  id: string
  to: string
  subject: string
  attempts: number
  enqueuedAt: string
  lastError?: string
  state: "pending" | "delayed" | "processing" | "dead"
}

const emptyForm: FormState = {
  host: "",
  port: "587",
  username: "",
  password: "",
  from_email: "",
  from_name: "",
  secure: false,
  order_notification_email: "",
}

const emptyCounts: QueueCounts = {
  pending: 0,
  delayed: 0,
  processing: 0,
  dead: 0,
}

const EmailSettingsPage = () => {
  const [form, setForm] = useState<FormState>(emptyForm)
  const [savedSnapshot, setSavedSnapshot] = useState<string>("")
  const [hasPassword, setHasPassword] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testTo, setTestTo] = useState("")
  const [queueRedis, setQueueRedis] = useState(false)
  const [queueCounts, setQueueCounts] = useState<QueueCounts>(emptyCounts)
  const [queueJobs, setQueueJobs] = useState<QueueJob[]>([])
  const [queueLoading, setQueueLoading] = useState(false)
  const [retryingId, setRetryingId] = useState<string | null>(null)

  const isDirty = useMemo(() => {
    const current = JSON.stringify({
      host: form.host,
      port: form.port,
      username: form.username,
      from_email: form.from_email,
      from_name: form.from_name,
      secure: form.secure,
      order_notification_email: form.order_notification_email,
      password: form.password,
    })
    return current !== savedSnapshot
  }, [form, savedSnapshot])

  const loadQueue = async () => {
    setQueueLoading(true)
    try {
      const response = await fetch("/admin/smtp/queue", {
        credentials: "include",
      })
      if (!response.ok) {
        throw new Error("Failed to load email queue")
      }
      const body = (await response.json()) as {
        redis?: boolean
        counts?: QueueCounts
        jobs?: QueueJob[]
      }
      setQueueRedis(Boolean(body.redis))
      setQueueCounts(body.counts || emptyCounts)
      setQueueJobs(body.jobs || [])
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load email queue"
      )
    } finally {
      setQueueLoading(false)
    }
  }

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch("/admin/smtp", {
          credentials: "include",
        })
        if (!response.ok) {
          throw new Error("Failed to load SMTP settings")
        }
        const body = (await response.json()) as { smtp: SmtpSettings | null }
        if (body.smtp) {
          const next: FormState = {
            host: body.smtp.host || "",
            port: String(body.smtp.port ?? 587),
            username: body.smtp.username || "",
            password: "",
            from_email: body.smtp.from_email || "",
            from_name: body.smtp.from_name || "",
            secure: Boolean(body.smtp.secure),
            order_notification_email:
              body.smtp.order_notification_email || "",
          }
          setForm(next)
          setHasPassword(Boolean(body.smtp.has_password))
          setSavedSnapshot(
            JSON.stringify({
              host: next.host,
              port: next.port,
              username: next.username,
              from_email: next.from_email,
              from_name: next.from_name,
              secure: next.secure,
              order_notification_email: next.order_notification_email,
              password: "",
            })
          )
        } else {
          setSavedSnapshot(
            JSON.stringify({
              host: emptyForm.host,
              port: emptyForm.port,
              username: emptyForm.username,
              from_email: emptyForm.from_email,
              from_name: emptyForm.from_name,
              secure: emptyForm.secure,
              order_notification_email: emptyForm.order_notification_email,
              password: "",
            })
          )
        }
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to load SMTP settings"
        )
      } finally {
        setLoading(false)
      }
    }
    void load()
    void loadQueue()
  }, [])

  const onRetryDead = async (id?: string) => {
    setRetryingId(id || "__all__")
    try {
      const response = await fetch("/admin/smtp/queue", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : { all: true }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(body?.message || "Failed to requeue email")
      }
      toast.success(
        id
          ? "Email requeued for retry"
          : `Requeued ${body.requeued ?? 0} failed email(s)`
      )
      await loadQueue()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to requeue email"
      )
    } finally {
      setRetryingId(null)
    }
  }

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const onSave = async () => {
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        host: form.host.trim(),
        port: Number(form.port),
        username: form.username.trim(),
        from_email: form.from_email.trim(),
        from_name: form.from_name.trim(),
        secure: form.secure,
        order_notification_email: form.order_notification_email.trim() || null,
      }
      if (form.password.trim()) {
        payload.password = form.password
      }

      const response = await fetch("/admin/smtp", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const body = await response.json()
      if (!response.ok) {
        throw new Error(body?.message || "Failed to save SMTP settings")
      }

      const smtp = body.smtp as SmtpSettings
      const next: FormState = {
        host: smtp.host,
        port: String(smtp.port),
        username: smtp.username,
        password: "",
        from_email: smtp.from_email,
        from_name: smtp.from_name,
        secure: Boolean(smtp.secure),
        order_notification_email: smtp.order_notification_email || "",
      }
      setForm(next)
      setHasPassword(Boolean(smtp.has_password))
      setSavedSnapshot(
        JSON.stringify({
          host: next.host,
          port: next.port,
          username: next.username,
          from_email: next.from_email,
          from_name: next.from_name,
          secure: next.secure,
          order_notification_email: next.order_notification_email,
          password: "",
        })
      )
      toast.success("SMTP settings saved")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save SMTP settings"
      )
    } finally {
      setSaving(false)
    }
  }

  const onSendTest = async () => {
    if (isDirty) {
      toast.error("Save your SMTP settings before sending a test email")
      return
    }
    if (!testTo.trim()) {
      toast.error("Enter a recipient email for the test")
      return
    }

    setTesting(true)
    try {
      const response = await fetch("/admin/smtp/test", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testTo.trim() }),
      })
      const body = await response.json()
      if (!response.ok) {
        throw new Error(body?.message || "Failed to send test email")
      }
      toast.success(`Test email sent to ${testTo.trim()}`)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send test email"
      )
    } finally {
      setTesting(false)
    }
  }

  if (loading) {
    return (
      <Container className="p-8">
        <Text>Loading SMTP settings...</Text>
      </Container>
    )
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h1">Email</Heading>
          <Text className="text-ui-fg-subtle" size="small">
            Configure custom SMTP used for order confirmation and shipping emails.
          </Text>
        </div>
        <Button onClick={onSave} isLoading={saving} disabled={!isDirty}>
          Save
        </Button>
      </div>

      <div className="grid gap-4 px-6 py-6 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="smtp-host">SMTP host</Label>
          <Input
            id="smtp-host"
            value={form.host}
            onChange={(e) => updateField("host", e.target.value)}
            placeholder="smtp.gmail.com"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="smtp-port">Port</Label>
          <Input
            id="smtp-port"
            type="number"
            value={form.port}
            onChange={(e) => updateField("port", e.target.value)}
            placeholder="587"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="smtp-username">Username</Label>
          <Input
            id="smtp-username"
            value={form.username}
            onChange={(e) => updateField("username", e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="smtp-password">Password</Label>
          <Input
            id="smtp-password"
            type="password"
            value={form.password}
            onChange={(e) => updateField("password", e.target.value)}
            placeholder={
              hasPassword
                ? "Leave blank to keep the current password"
                : "SMTP password"
            }
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="smtp-from-email">From email</Label>
          <Input
            id="smtp-from-email"
            type="email"
            value={form.from_email}
            onChange={(e) => updateField("from_email", e.target.value)}
            placeholder="support@example.com"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="smtp-from-name">From name</Label>
          <Input
            id="smtp-from-name"
            value={form.from_name}
            onChange={(e) => updateField("from_name", e.target.value)}
            placeholder="Your store's name"
          />
        </div>
        <div className="flex items-center gap-3 md:col-span-2">
          <Switch
            id="smtp-secure"
            checked={form.secure}
            onCheckedChange={(checked) => updateField("secure", checked)}
          />
          <Label htmlFor="smtp-secure">
            Use TLS / SSL (enable for port 465; leave off for STARTTLS on 587)
          </Label>
        </div>
      </div>

      <div className="px-6 py-6">
        <Heading level="h2" className="mb-2">
          Order notification email
        </Heading>
        <Text className="text-ui-fg-subtle mb-4" size="small">
          Receives a copy whenever an order is placed. Leave blank to fall back
          to the order email in Store Front Assets.
        </Text>
        <div className="flex flex-col gap-2 max-w-xl">
          <Label htmlFor="smtp-order-notification">Admin inbox</Label>
          <Input
            id="smtp-order-notification"
            type="email"
            value={form.order_notification_email}
            onChange={(e) =>
              updateField("order_notification_email", e.target.value)
            }
            placeholder="support@example.com"
          />
        </div>
      </div>

      <div className="px-6 py-6">
        <Heading level="h2" className="mb-2">
          Send test email
        </Heading>
        <Text className="text-ui-fg-subtle mb-4" size="small">
          Uses the saved SMTP configuration and sends immediately, so a
          failure shows here. Order, invite, and password-reset mail is
          queued in Redis and retried in the background. Save changes before
          testing.
        </Text>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-2">
            <Label htmlFor="smtp-test-to">Recipient</Label>
            <Input
              id="smtp-test-to"
              type="email"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <Button
            variant="secondary"
            onClick={onSendTest}
            isLoading={testing}
            disabled={isDirty}
          >
            Send test email
          </Button>
        </div>
      </div>

      <div className="px-6 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Heading level="h2" className="mb-1">
              Failed / queued email
            </Heading>
            <Text className="text-ui-fg-subtle" size="small">
              Redis-backed send queue. Dead letters can be requeued after SMTP
              is fixed.
            </Text>
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="small"
              onClick={() => void loadQueue()}
              isLoading={queueLoading}
            >
              Refresh
            </Button>
            {queueCounts.dead > 0 ? (
              <Button
                size="small"
                onClick={() => void onRetryDead()}
                isLoading={retryingId === "__all__"}
              >
                Retry all failed
              </Button>
            ) : null}
          </div>
        </div>

        {!queueRedis ? (
          <Text size="small" className="text-ui-fg-subtle">
            Redis is not configured — mail sends directly and is not queued.
          </Text>
        ) : (
          <>
            <Text size="small" className="mb-4 text-ui-fg-subtle">
              Pending {queueCounts.pending} · Delayed {queueCounts.delayed} ·
              Processing {queueCounts.processing} · Failed {queueCounts.dead}
            </Text>
            {queueJobs.length === 0 ? (
              <Text size="small" className="text-ui-fg-subtle">
                Queue is empty.
              </Text>
            ) : (
              <ul className="flex flex-col gap-3">
                {queueJobs.map((job) => (
                  <li
                    key={`${job.state}-${job.id}`}
                    className="rounded-md border border-ui-border-base px-4 py-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <Text size="small" className="break-all font-medium">
                          {job.subject}
                        </Text>
                        <Text
                          size="small"
                          className="text-ui-fg-subtle break-all"
                        >
                          To {job.to} · {job.state} · attempts {job.attempts}
                        </Text>
                        {job.lastError ? (
                          <Text
                            size="small"
                            className="mt-1 text-ui-fg-error break-words"
                          >
                            {job.lastError}
                          </Text>
                        ) : null}
                      </div>
                      {job.state === "dead" ? (
                        <Button
                          size="small"
                          variant="secondary"
                          onClick={() => void onRetryDead(job.id)}
                          isLoading={retryingId === job.id}
                        >
                          Resend
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Email",
  icon: Envelope,
})

export default EmailSettingsPage
