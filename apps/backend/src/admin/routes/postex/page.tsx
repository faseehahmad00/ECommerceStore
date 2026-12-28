import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Button,
  Container,
  Heading,
  Input,
  Label,
  Text,
  toast,
} from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { TruckFast } from "@medusajs/icons"

type PostexSettings = {
  id: string
  webhook_header_key: string
  has_token: boolean
  has_webhook_secret: boolean
  webhook_url: string
}

type FormState = {
  token: string
  webhook_header_key: string
  webhook_header_value: string
}

const emptyForm: FormState = {
  token: "",
  webhook_header_key: "x-postex-webhook",
  webhook_header_value: "",
}

type TrackResult = {
  tracking_number: string
  tracking_url: string
  order_id: string | null
  order_ref: string | null
  status: string | null
  status_code: string | null
  status_history: string | null
}

const PostexSettingsPage = () => {
  const [form, setForm] = useState<FormState>(emptyForm)
  const [savedSnapshot, setSavedSnapshot] = useState("")
  const [hasToken, setHasToken] = useState(false)
  const [hasWebhookSecret, setHasWebhookSecret] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState(
    `${window.location.origin}/hooks/postex`
  )
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [trackQuery, setTrackQuery] = useState("")
  const [tracking, setTracking] = useState(false)
  const [trackResult, setTrackResult] = useState<TrackResult | null>(null)
  const [trackJourney, setTrackJourney] = useState("")

  const isDirty = useMemo(() => {
    const current = JSON.stringify({
      token: form.token,
      webhook_header_key: form.webhook_header_key,
      webhook_header_value: form.webhook_header_value,
    })
    return current !== savedSnapshot
  }, [form, savedSnapshot])

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch("/admin/postex/settings", {
          credentials: "include",
        })
        if (!response.ok) {
          throw new Error("Failed to load PostEx settings")
        }
        const body = (await response.json()) as {
          postex: PostexSettings | null
        }
        if (body.postex) {
          const next: FormState = {
            token: "",
            webhook_header_key:
              body.postex.webhook_header_key || "x-postex-webhook",
            webhook_header_value: "",
          }
          setForm(next)
          setHasToken(Boolean(body.postex.has_token))
          setHasWebhookSecret(Boolean(body.postex.has_webhook_secret))
          setWebhookUrl(body.postex.webhook_url)
          setSavedSnapshot(
            JSON.stringify({
              token: "",
              webhook_header_key: next.webhook_header_key,
              webhook_header_value: "",
            })
          )
        } else {
          setSavedSnapshot(
            JSON.stringify({
              token: "",
              webhook_header_key: emptyForm.webhook_header_key,
              webhook_header_value: "",
            })
          )
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load PostEx settings"
        )
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  const updateField = <K extends keyof FormState>(
    key: K,
    value: FormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const onSave = async () => {
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        webhook_header_key: form.webhook_header_key.trim() || "x-postex-webhook",
      }
      if (form.token.trim()) {
        payload.token = form.token.trim()
      }
      if (form.webhook_header_value.trim()) {
        payload.webhook_header_value = form.webhook_header_value.trim()
      }

      const response = await fetch("/admin/postex/settings", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const body = await response.json()
      if (!response.ok) {
        throw new Error(body?.message || "Failed to save PostEx settings")
      }

      const postex = body.postex as PostexSettings
      const next: FormState = {
        token: "",
        webhook_header_key: postex.webhook_header_key,
        webhook_header_value: "",
      }
      setForm(next)
      setHasToken(Boolean(postex.has_token))
      setHasWebhookSecret(Boolean(postex.has_webhook_secret))
      setWebhookUrl(postex.webhook_url)
      setSavedSnapshot(
        JSON.stringify({
          token: "",
          webhook_header_key: next.webhook_header_key,
          webhook_header_value: "",
        })
      )
      toast.success("PostEx settings saved")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save PostEx settings"
      )
    } finally {
      setSaving(false)
    }
  }

  const onTest = async () => {
    if (isDirty) {
      toast.error("Save PostEx settings before testing the connection")
      return
    }
    if (!hasToken) {
      toast.error("Save a PostEx API token first")
      return
    }

    setTesting(true)
    try {
      const response = await fetch("/admin/postex/settings/test", {
        method: "POST",
        credentials: "include",
      })
      const body = await response.json()
      if (!response.ok) {
        throw new Error(body?.message || "PostEx connection test failed")
      }
      toast.success(
        `Connected. Found ${body.address_count ?? 0} pickup address(es).`
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "PostEx connection test failed"
      )
    } finally {
      setTesting(false)
    }
  }

  const copyWebhookUrl = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl)
      toast.success("Webhook URL copied")
    } catch {
      toast.error("Could not copy URL")
    }
  }

  const formatJourney = (historyJson: string | null): string => {
    if (!historyJson) {
      return ""
    }
    try {
      const parsed = JSON.parse(historyJson) as Array<{
        transactionStatusMessage?: string
        transactionStatusMessageCode?: string
      }>
      if (!Array.isArray(parsed)) {
        return ""
      }
      return parsed
        .map((h) =>
          `${h.transactionStatusMessageCode || ""} ${
            h.transactionStatusMessage || ""
          }`.trim()
        )
        .filter(Boolean)
        .join(" → ")
    } catch {
      return ""
    }
  }

  const onTrackOrder = async () => {
    const q = trackQuery.trim()
    if (!q) {
      toast.error("Enter a PostEx tracking number or order reference")
      return
    }
    if (!hasToken) {
      toast.error("Save a PostEx API token first")
      return
    }

    setTracking(true)
    setTrackResult(null)
    setTrackJourney("")
    try {
      const response = await fetch(
        `/admin/postex/track?q=${encodeURIComponent(q)}`,
        { credentials: "include" }
      )
      const body = await response.json()
      if (!response.ok) {
        throw new Error(body?.message || "Track order failed")
      }

      const result: TrackResult = {
        tracking_number: body.tracking_number,
        tracking_url: body.tracking_url,
        order_id: body.order_id || null,
        order_ref: body.order_ref || null,
        status: body.status || null,
        status_code: body.status_code || null,
        status_history: body.status_history || null,
      }
      setTrackResult(result)
      setTrackJourney(formatJourney(result.status_history))
      toast.success(result.status ? `Status: ${result.status}` : "Tracked")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Track order failed"
      )
    } finally {
      setTracking(false)
    }
  }

  if (loading) {
    return (
      <Container className="p-8">
        <Text>Loading PostEx settings...</Text>
      </Container>
    )
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h1">PostEx</Heading>
          <Text className="text-ui-fg-subtle" size="small">
            API token and status webhook authentication for courier booking.
          </Text>
        </div>
        <Button onClick={onSave} isLoading={saving} disabled={!isDirty}>
          Save
        </Button>
      </div>

      <div className="grid gap-4 px-6 py-6 md:grid-cols-2">
        <div className="flex flex-col gap-2 md:col-span-2">
          <Label htmlFor="postex-token">API token</Label>
          <Input
            id="postex-token"
            type="password"
            autoComplete="new-password"
            placeholder={
              hasToken
                ? "Token saved — enter a new value to replace"
                : "Merchant token from PostEx dashboard"
            }
            value={form.token}
            onChange={(e) => updateField("token", e.target.value)}
          />
          <Text size="small" className="text-ui-fg-subtle">
            Sent as the{" "}
            <code className="text-xs">token</code> header on every PostEx API
            call. {hasToken ? "A token is already stored." : "Required."}
          </Text>
        </div>

        <div className="flex flex-col gap-2 md:col-span-2">
          <Label htmlFor="postex-webhook-url">Status Updates Webhook URL</Label>
          <div className="flex gap-2">
            <Input
              id="postex-webhook-url"
              value={webhookUrl}
              readOnly
              className="font-mono text-xs"
            />
            <Button variant="secondary" onClick={copyWebhookUrl}>
              Copy
            </Button>
          </div>
          <Text size="small" className="text-ui-fg-subtle">
            Paste this into PostEx merchant portal → Webhook Configuration →
            Status Updates Webhook. Production default is{" "}
            <code className="text-xs">
              {`${window.location.origin}/hooks/postex`}
            </code>
            . Override with env{" "}
            <code className="text-xs">POSTEX_WEBHOOK_PUBLIC_URL</code> if
            needed.
          </Text>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="postex-webhook-key">Webhook header key</Label>
          <Input
            id="postex-webhook-key"
            value={form.webhook_header_key}
            onChange={(e) => updateField("webhook_header_key", e.target.value)}
            placeholder="x-postex-webhook"
          />
          <Text size="small" className="text-ui-fg-subtle">
            Must match the Header Key field in the PostEx portal (e.g.{" "}
            <code className="text-xs">x-postex-webhook</code> or{" "}
            <code className="text-xs">Authorization</code>).
          </Text>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="postex-webhook-value">Webhook header value</Label>
          <Input
            id="postex-webhook-value"
            type="password"
            autoComplete="new-password"
            placeholder={
              hasWebhookSecret
                ? "Secret saved — enter a new value to replace"
                : "Shared secret / header value"
            }
            value={form.webhook_header_value}
            onChange={(e) =>
              updateField("webhook_header_value", e.target.value)
            }
          />
          <Text size="small" className="text-ui-fg-subtle">
            Must match the Header Value in PostEx. We reject webhooks without
            this header.{" "}
            {hasWebhookSecret
              ? "A secret is already stored."
              : "Required before webhooks are accepted."}
          </Text>
        </div>
      </div>

      <div className="flex flex-col gap-3 px-6 py-6">
        <Heading level="h2">Track order</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Look up a shipment by PostEx tracking number (CN) or order reference.
          Updates the local status when the booking exists in Medusa.
        </Text>
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex flex-1 flex-col gap-2">
            <Label htmlFor="postex-track-q">Tracking number or order ref</Label>
            <Input
              id="postex-track-q"
              value={trackQuery}
              placeholder="e.g. 22785340000011 or 39"
              onChange={(e) => setTrackQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  void onTrackOrder()
                }
              }}
            />
          </div>
          <Button
            onClick={onTrackOrder}
            isLoading={tracking}
            disabled={!hasToken || !trackQuery.trim()}
          >
            Track Order
          </Button>
        </div>

        {trackResult ? (
          <div className="flex flex-col gap-1 rounded-md border border-ui-border-base bg-ui-bg-subtle px-4 py-3">
            <Text size="small" className="text-ui-fg-base">
              Tracking:{" "}
              <a
                href={trackResult.tracking_url}
                target="_blank"
                rel="noreferrer"
                className="text-ui-fg-interactive underline"
              >
                {trackResult.tracking_number}
              </a>
              {trackResult.order_ref ? ` · Ref ${trackResult.order_ref}` : ""}
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              Status: {trackResult.status || "—"}
              {trackResult.status_code ? ` · ${trackResult.status_code}` : ""}
            </Text>
            {trackJourney ? (
              <Text size="small" className="text-ui-fg-subtle">
                Journey: {trackJourney}
              </Text>
            ) : null}
            {trackResult.order_id ? (
              <Text size="small">
                <a
                  href={`/app/orders/${trackResult.order_id}`}
                  className="text-ui-fg-interactive underline"
                >
                  Open Medusa order
                </a>
              </Text>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 px-6 py-6">
        <Heading level="h2">Connection test</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Calls PostEx get-merchant-address with your saved token.
        </Text>
        <div>
          <Button
            variant="secondary"
            onClick={onTest}
            isLoading={testing}
            disabled={isDirty || !hasToken}
          >
            Test connection
          </Button>
        </div>
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "PostEx",
  icon: TruckFast,
})

export default PostexSettingsPage
