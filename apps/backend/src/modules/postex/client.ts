import { MedusaError } from "@medusajs/framework/utils"

export const POSTEX_API_BASE =
  "https://api.postex.pk/services/integration/api/order"

export type PostexOperationalCity = {
  operationalCityName: string
  countryName?: string
  isPickupCity?: boolean | string
  isDeliveryCity?: boolean | string
}

export type PostexMerchantAddress = {
  phone1?: string
  phone2?: string
  contactPersonName?: string
  cityName?: string
  address?: string
  addressCode: string
}

export type PostexCreateOrderInput = {
  cityName: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  invoiceDivision: number
  invoicePayment: number | string
  items: number
  orderDetail?: string
  orderRefNumber: string
  orderType: "Normal" | "Reverse" | "Replacement" | string
  transactionNotes?: string
  pickupAddressCode?: string
  storeAddressCode?: string
}

export type PostexCreateOrderResult = {
  trackingNumber: string
  orderStatus?: string
  orderDate?: string
}

export type PostexTrackResult = {
  trackingNumber?: string
  orderRefNumber?: string
  transactionStatus?: string
  cityName?: string
  customerName?: string
  customerPhone?: string
  deliveryAddress?: string
  invoicePayment?: number
  transactionStatusHistory?: Array<{
    transactionStatusMessage?: string
    transactionStatusMessageCode?: string
  }>
  [key: string]: unknown
}

type PostexEnvelope<T> = {
  statusCode?: string | number
  statusMessage?: string
  dist?: T
}

function asBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value
  }
  if (typeof value === "string") {
    return value.toLowerCase() === "true" || value === "1"
  }
  return Boolean(value)
}

export class PostexApiClient {
  constructor(
    private readonly token: string,
    private readonly baseUrl: string = POSTEX_API_BASE
  ) {}

  async getOperationalCities(
    operationalCityType?: "pickup" | "delivery" | null
  ): Promise<PostexOperationalCity[]> {
    const query =
      operationalCityType != null
        ? `?operationalCityType=${encodeURIComponent(operationalCityType)}`
        : ""
    const data = await this.requestJson<PostexEnvelope<PostexOperationalCity[]>>(
      "GET",
      `/v2/get-operational-city${query}`
    )
    const cities = Array.isArray(data.dist) ? data.dist : []
    return cities.map((city) => ({
      ...city,
      isPickupCity: asBoolean(city.isPickupCity),
      isDeliveryCity: asBoolean(city.isDeliveryCity),
    }))
  }

  async getMerchantAddresses(
    cityName?: string
  ): Promise<PostexMerchantAddress[]> {
    const query = cityName
      ? `?cityName=${encodeURIComponent(cityName)}`
      : ""
    const data = await this.requestJson<
      PostexEnvelope<PostexMerchantAddress[]>
    >("GET", `/v1/get-merchant-address${query}`)
    return Array.isArray(data.dist) ? data.dist : []
  }

  async createOrder(
    payload: PostexCreateOrderInput
  ): Promise<PostexCreateOrderResult> {
    const data = await this.requestJson<PostexEnvelope<PostexCreateOrderResult>>(
      "POST",
      "/v3/create-order",
      payload
    )
    if (!data.dist?.trackingNumber) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        data.statusMessage || "PostEx create-order returned no tracking number"
      )
    }
    return data.dist
  }

  async trackOrder(trackingNumber: string): Promise<PostexTrackResult> {
    const data = await this.requestJson<PostexEnvelope<PostexTrackResult>>(
      "GET",
      `/v1/track-order/${encodeURIComponent(trackingNumber)}`
    )
    return data.dist || {}
  }

  async cancelOrder(trackingNumber: string): Promise<void> {
    await this.requestJson<unknown>("PUT", "/v1/cancel-order", {
      trackingNumber,
    })
  }

  async getAirwayBill(trackingNumbers: string[]): Promise<Buffer> {
    if (!trackingNumbers.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "At least one tracking number is required for airway bill"
      )
    }
    if (trackingNumbers.length > 10) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "PostEx airway bill supports at most 10 tracking numbers"
      )
    }
    const query = `?trackingNumbers=${encodeURIComponent(
      trackingNumbers.join(",")
    )}`
    return this.requestBuffer("GET", `/v1/get-invoice${query}`)
  }

  private async requestJson<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const response = await this.fetchRaw(method, path, body)
    const text = await response.text()
    let parsed: unknown = null
    if (text) {
      try {
        parsed = JSON.parse(text)
      } catch {
        throw new MedusaError(
          MedusaError.Types.UNEXPECTED_STATE,
          `PostEx returned non-JSON (${response.status}): ${text.slice(0, 200)}`
        )
      }
    }

    if (!response.ok) {
      const message =
        typeof parsed === "object" &&
        parsed &&
        "message" in parsed &&
        typeof (parsed as { message?: unknown }).message === "string"
          ? (parsed as { message: string }).message
          : typeof parsed === "object" &&
              parsed &&
              "statusMessage" in parsed &&
              typeof (parsed as { statusMessage?: unknown }).statusMessage ===
                "string"
            ? (parsed as { statusMessage: string }).statusMessage
            : text.slice(0, 300) || response.statusText
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `PostEx ${method} ${path} failed (${response.status}): ${message}`
      )
    }

    return parsed as T
  }

  private async requestBuffer(method: string, path: string): Promise<Buffer> {
    const response = await this.fetchRaw(method, path)
    const buffer = Buffer.from(await response.arrayBuffer())
    if (!response.ok) {
      const preview = buffer.toString("utf8").slice(0, 300)
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `PostEx ${method} ${path} failed (${response.status}): ${preview}`
      )
    }
    return buffer
  }

  private async fetchRaw(
    method: string,
    path: string,
    body?: unknown
  ): Promise<Response> {
    const headers: Record<string, string> = {
      token: this.token,
      Accept: "application/json, application/pdf, */*",
    }
    let payload: string | undefined
    if (body !== undefined) {
      headers["Content-Type"] = "application/json"
      payload = JSON.stringify(body)
    }

    try {
      return await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: payload,
      })
    } catch (error) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `PostEx network error on ${method} ${path}: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    }
  }
}
