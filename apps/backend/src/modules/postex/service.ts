import { adminUrl } from "../../lib/store-profile"
import { MedusaError, MedusaService } from "@medusajs/framework/utils"
import { PostexApiClient } from "./client"
import type {
  PostexCreateOrderInput,
  PostexCreateOrderResult,
  PostexMerchantAddress,
  PostexOperationalCity,
  PostexTrackResult,
} from "./client"
import PostexSettings from "./models/postex-settings"
import PostexShipment from "./models/postex-shipment"
import { isPostexCanceledStatus } from "./utils/canceled-status"
import { decryptSecret, encryptSecret } from "./utils/crypto"
import type { ParsedPostexWebhook } from "./utils/webhook-payload"
import { appendWebhookStatusHistory } from "./utils/webhook-status-history"

export type PostexSettingsInput = {
  token?: string
  webhook_header_key?: string
  webhook_header_value?: string
}

export type PostexSettingsPublic = {
  id: string
  webhook_header_key: string
  has_token: boolean
  has_webhook_secret: boolean
  webhook_url: string
  updated_at: string | Date
}

export type PostexShipmentRecord = {
  id: string
  order_id: string
  tracking_number: string
  order_ref: string
  pickup_address_code: string | null
  status: string | null
  status_code: string | null
  status_history: string | null
  last_payload: string | null
  assigned_at: string | Date
  canceled_at: string | Date | null
}

function resolveWebhookUrl(): string {
  const explicit = process.env.POSTEX_WEBHOOK_PUBLIC_URL?.trim()
  if (explicit) {
    return explicit
  }
  return `${new URL(adminUrl()).origin}/hooks/postex`
}

class PostexModuleService extends MedusaService({
  PostexSettings,
  PostexShipment,
}) {
  async getSettings(): Promise<PostexSettingsPublic | null> {
    const [settings] = await this.listPostexSettings({}, { take: 1 })
    if (!settings) {
      return null
    }
    return this.toPublic(settings)
  }

  async upsertSettings(
    input: PostexSettingsInput
  ): Promise<PostexSettingsPublic> {
    const [existing] = await this.listPostexSettings({}, { take: 1 })

    const token = input.token?.trim()
    if (!existing && !token) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "PostEx API token is required when saving settings for the first time"
      )
    }

    const headerKey =
      input.webhook_header_key?.trim() ||
      existing?.webhook_header_key ||
      "x-postex-webhook"

    const webhookValue = input.webhook_header_value?.trim()

    const data: Record<string, unknown> = {
      webhook_header_key: headerKey,
    }

    if (token) {
      data.token_encrypted = encryptSecret(token)
    } else if (existing) {
      data.token_encrypted = existing.token_encrypted
    }

    if (webhookValue) {
      data.webhook_header_value_encrypted = encryptSecret(webhookValue)
    } else if (existing) {
      data.webhook_header_value_encrypted =
        existing.webhook_header_value_encrypted
    } else {
      data.webhook_header_value_encrypted = null
    }

    if (existing) {
      const updated = await this.updatePostexSettings({
        id: existing.id,
        ...data,
      })
      const record = Array.isArray(updated) ? updated[0] : updated
      return this.toPublic(record)
    }

    const created = await this.createPostexSettings(data)
    const record = Array.isArray(created) ? created[0] : created
    return this.toPublic(record)
  }

  async getDecryptedToken(): Promise<string> {
    const [settings] = await this.listPostexSettings({}, { take: 1 })
    if (!settings?.token_encrypted) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "PostEx API token is not configured"
      )
    }
    return decryptSecret(settings.token_encrypted)
  }

  async getWebhookAuth(): Promise<{
    headerKey: string
    headerValue: string | null
  }> {
    const [settings] = await this.listPostexSettings({}, { take: 1 })
    if (!settings) {
      return { headerKey: "x-postex-webhook", headerValue: null }
    }
    const headerValue = settings.webhook_header_value_encrypted
      ? decryptSecret(settings.webhook_header_value_encrypted)
      : null
    return {
      headerKey: settings.webhook_header_key || "x-postex-webhook",
      headerValue,
    }
  }

  async getClient(): Promise<PostexApiClient> {
    const token = await this.getDecryptedToken()
    return new PostexApiClient(token)
  }

  async testConnection(): Promise<{
    ok: true
    address_count: number
    addresses: PostexMerchantAddress[]
  }> {
    const client = await this.getClient()
    const addresses = await client.getMerchantAddresses()
    return {
      ok: true,
      address_count: addresses.length,
      addresses,
    }
  }

  async listDeliveryCities(): Promise<string[]> {
    const client = await this.getClient()
    const cities = await client.getOperationalCities("delivery")
    const names = cities
      .filter((c) => c.isDeliveryCity !== false)
      .map((c) => c.operationalCityName?.trim())
      .filter((name): name is string => Boolean(name))

    const unique = Array.from(new Set(names))
    unique.sort((a, b) => a.localeCompare(b))
    return unique
  }

  async listPickupAddresses(
    cityName?: string
  ): Promise<PostexMerchantAddress[]> {
    const client = await this.getClient()
    return client.getMerchantAddresses(cityName)
  }

  async createRemoteOrder(
    payload: PostexCreateOrderInput
  ): Promise<PostexCreateOrderResult> {
    const client = await this.getClient()
    return client.createOrder(payload)
  }

  async trackRemoteOrder(trackingNumber: string): Promise<PostexTrackResult> {
    const client = await this.getClient()
    return client.trackOrder(trackingNumber)
  }

  async cancelRemoteOrder(trackingNumber: string): Promise<void> {
    const client = await this.getClient()
    await client.cancelOrder(trackingNumber)
  }

  async getRemoteAirwayBill(trackingNumbers: string[]): Promise<Buffer> {
    const client = await this.getClient()
    return client.getAirwayBill(trackingNumbers)
  }

  async getActiveShipmentForOrder(
    orderId: string
  ): Promise<PostexShipmentRecord | null> {
    const latest = await this.getLatestShipmentForOrder(orderId)
    if (
      !latest ||
      latest.canceled_at ||
      isPostexCanceledStatus({
        status: latest.status,
        status_code: latest.status_code,
        status_history: latest.status_history,
      })
    ) {
      return null
    }
    return latest
  }

  async getLatestShipmentForOrder(
    orderId: string
  ): Promise<PostexShipmentRecord | null> {
    const [shipment] = await this.listPostexShipments(
      { order_id: orderId },
      { take: 1, order: { assigned_at: "DESC" } }
    )
    if (!shipment) {
      return null
    }
    return this.finalizeCanceledIfNeeded(this.toShipment(shipment))
  }


  async getShipmentByTracking(
    trackingNumber: string
  ): Promise<PostexShipmentRecord | null> {
    const [shipment] = await this.listPostexShipments(
      { tracking_number: trackingNumber },
      { take: 1, order: { assigned_at: "DESC" } }
    )
    return shipment ? this.toShipment(shipment) : null
  }

  async getShipmentByOrderRef(
    orderRef: string
  ): Promise<PostexShipmentRecord | null> {
    const [shipment] = await this.listPostexShipments(
      { order_ref: orderRef },
      { take: 1, order: { assigned_at: "DESC" } }
    )
    return shipment ? this.toShipment(shipment) : null
  }

  async recordAssignment(input: {
    order_id: string
    tracking_number: string
    order_ref: string
    pickup_address_code?: string | null
    status?: string | null
  }): Promise<PostexShipmentRecord> {
    const existing = await this.getActiveShipmentForOrder(input.order_id)
    if (existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Order already assigned to PostEx (${existing.tracking_number})`
      )
    }

    const created = await this.createPostexShipments({
      order_id: input.order_id,
      tracking_number: input.tracking_number,
      order_ref: input.order_ref,
      pickup_address_code: input.pickup_address_code || null,
      status: input.status || "UnBooked",
      status_code: null,
      status_history: null,
      last_payload: null,
      assigned_at: new Date(),
      canceled_at: null,
    })
    const record = Array.isArray(created) ? created[0] : created
    return this.toShipment(record)
  }

  async markShipmentCanceled(
    shipmentId: string
  ): Promise<PostexShipmentRecord> {
    const updated = await this.updatePostexShipments({
      id: shipmentId,
      canceled_at: new Date(),
      status: "Cancelled",
    })
    const record = Array.isArray(updated) ? updated[0] : updated
    return this.toShipment(record)
  }

  async applyWebhookUpdate(
    shipmentId: string,
    parsed: ParsedPostexWebhook
  ): Promise<PostexShipmentRecord> {
    const [existing] = await this.listPostexShipments(
      { id: shipmentId },
      { take: 1 }
    )
    if (!existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `PostEx shipment ${shipmentId} not found`
      )
    }

    const historyJson = appendWebhookStatusHistory(existing.status_history, {
      status: parsed.status,
      statusCode: parsed.statusCode,
      statusUpdateDatetime: parsed.statusUpdateDatetime,
      statusHistory: parsed.statusHistory,
    })

    const patch: Record<string, unknown> = {
      id: shipmentId,
      last_payload: JSON.stringify(parsed.raw),
    }

    if (parsed.status) {
      patch.status = parsed.status
      // Clear stale track-API codes when the webhook has a new status without one
      patch.status_code = parsed.statusCode || null
    } else if (parsed.statusCode) {
      patch.status_code = parsed.statusCode
    }

    if (historyJson) {
      patch.status_history = historyJson
    }

    const updated = await this.updatePostexShipments(patch)
    const record = Array.isArray(updated) ? updated[0] : updated
    return this.finalizeCanceledIfNeeded(this.toShipment(record))
  }

  async applyTrackUpdate(
    shipmentId: string,
    track: PostexTrackResult
  ): Promise<PostexShipmentRecord> {
    const history = track.transactionStatusHistory
    const statusCode =
      history?.[history.length - 1]?.transactionStatusMessageCode || null
    const updated = await this.updatePostexShipments({
      id: shipmentId,
      status: track.transactionStatus || null,
      status_code: statusCode,
      status_history: history ? JSON.stringify(history) : null,
      last_payload: JSON.stringify(track),
    })
    const record = Array.isArray(updated) ? updated[0] : updated
    return this.finalizeCanceledIfNeeded(this.toShipment(record))
  }

  private async finalizeCanceledIfNeeded(
    shipment: PostexShipmentRecord
  ): Promise<PostexShipmentRecord> {
    if (shipment.canceled_at) {
      return shipment
    }
    if (
      !isPostexCanceledStatus({
        status: shipment.status,
        status_code: shipment.status_code,
        status_history: shipment.status_history,
      })
    ) {
      return shipment
    }
    return this.markShipmentCanceled(shipment.id)
  }

  /** Exposed for city cache helpers / typing. */
  async fetchOperationalCities(
    type?: "pickup" | "delivery" | null
  ): Promise<PostexOperationalCity[]> {
    const client = await this.getClient()
    return client.getOperationalCities(type)
  }

  private toPublic(settings: {
    id: string
    webhook_header_key: string
    token_encrypted?: string | null
    webhook_header_value_encrypted?: string | null
    updated_at: string | Date
  }): PostexSettingsPublic {
    return {
      id: settings.id,
      webhook_header_key: settings.webhook_header_key || "x-postex-webhook",
      has_token: Boolean(settings.token_encrypted),
      has_webhook_secret: Boolean(settings.webhook_header_value_encrypted),
      webhook_url: resolveWebhookUrl(),
      updated_at: settings.updated_at,
    }
  }

  private toShipment(record: {
    id: string
    order_id: string
    tracking_number: string
    order_ref: string
    pickup_address_code?: string | null
    status?: string | null
    status_code?: string | null
    status_history?: string | null
    last_payload?: string | null
    assigned_at: string | Date
    canceled_at?: string | Date | null
  }): PostexShipmentRecord {
    return {
      id: record.id,
      order_id: record.order_id,
      tracking_number: record.tracking_number,
      order_ref: record.order_ref,
      pickup_address_code: record.pickup_address_code || null,
      status: record.status || null,
      status_code: record.status_code || null,
      status_history: record.status_history || null,
      last_payload: record.last_payload || null,
      assigned_at: record.assigned_at,
      canceled_at: record.canceled_at || null,
    }
  }
}

export default PostexModuleService
