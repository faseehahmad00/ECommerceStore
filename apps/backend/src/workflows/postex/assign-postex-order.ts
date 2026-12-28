import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { POSTEX_MODULE } from "../../modules/postex"
import type PostexModuleService from "../../modules/postex/service"
import { postexInvoicePayment } from "../../lib/postex-order-amount"
import { mergeOrderPostexMetadata } from "../../lib/postex-order-metadata"
import { toPostexPhone } from "../../modules/postex/utils/phone"
import { postexTrackingUrl } from "../../modules/postex/utils/tracking-url"

export type AssignPostexOrderInput = {
  order_id: string
  pickup_address_code?: string
}

const assignPostexOrderStep = createStep(
  "assign-postex-order",
  async (input: AssignPostexOrderInput, { container }) => {
    const postex: PostexModuleService = container.resolve(POSTEX_MODULE)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)

    const existing = await postex.getActiveShipmentForOrder(input.order_id)
    if (existing) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Order already assigned to PostEx (${existing.tracking_number})`
      )
    }

    const { data: orders } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "currency_code",
        "total",
        "metadata",
        "shipping_address.*",
        "items.*",
        "summary.*",
      ],
      filters: { id: input.order_id },
    })

    const order = orders?.[0] as
      | {
          id: string
          display_id?: number | string | null
          metadata?: Record<string, unknown> | null
          total?: unknown
          summary?: { total?: unknown } | null
          shipping_address?: {
            first_name?: string | null
            last_name?: string | null
            address_1?: string | null
            address_2?: string | null
            city?: string | null
            phone?: string | null
          } | null
          items?: Array<{
            quantity?: number
            title?: string | null
            product_title?: string | null
            variant_sku?: string | null
          }> | null
        }
      | undefined

    if (!order) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Order not found")
    }

    const address = order.shipping_address
    if (!address?.city?.trim() || !address.address_1?.trim()) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Order shipping address city and street are required for PostEx"
      )
    }

    const customerName = [address.first_name, address.last_name]
      .filter(Boolean)
      .join(" ")
      .trim()
    if (!customerName) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Customer name is required for PostEx"
      )
    }

    const phone = toPostexPhone(address.phone)
    if (!phone) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Customer phone must be a Pakistani mobile (03xxxxxxxxx) for PostEx"
      )
    }

    const addresses = await postex.listPickupAddresses()
    if (!addresses.length) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "No PostEx pickup addresses found on the merchant account"
      )
    }

    let pickupCode = input.pickup_address_code?.trim() || ""
    if (!pickupCode) {
      if (addresses.length === 1) {
        pickupCode = addresses[0].addressCode
      } else {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Multiple PostEx pickup addresses exist; select one before assigning"
        )
      }
    } else if (!addresses.some((a) => a.addressCode === pickupCode)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Unknown PostEx pickup address code: ${pickupCode}`
      )
    }

    const items = order.items || []
    const itemCount = items.reduce(
      (sum, item) => sum + Math.max(1, Number(item.quantity) || 1),
      0
    )
    const orderDetail = items
      .map((item) => {
        const qty = Math.max(1, Number(item.quantity) || 1)
        const title =
          item.product_title || item.title || item.variant_sku || "Item"
        const sku = item.variant_sku ? ` (${item.variant_sku})` : ""
        return `${qty}x ${title}${sku}`
      })
      .join("; ")
      .slice(0, 480)

    const orderRef = String(order.display_id ?? order.id)
    const invoicePayment = postexInvoicePayment({
      total: order.total as number | string | undefined,
      summary: order.summary as { total?: number | string } | null | undefined,
      metadata: order.metadata,
    })

    const deliveryAddress = [address.address_1, address.address_2]
      .filter(Boolean)
      .join(", ")

    const created = await postex.createRemoteOrder({
      cityName: address.city.trim(),
      customerName,
      customerPhone: phone,
      deliveryAddress,
      invoiceDivision: 1,
      invoicePayment,
      items: Math.max(1, itemCount),
      orderDetail: orderDetail || undefined,
      orderRefNumber: orderRef,
      orderType: "Normal",
      pickupAddressCode: pickupCode,
    })

    const shipment = await postex.recordAssignment({
      order_id: order.id,
      tracking_number: created.trackingNumber,
      order_ref: orderRef,
      pickup_address_code: pickupCode,
      status: created.orderStatus || "UnBooked",
    })

    await mergeOrderPostexMetadata(container, order.id, {
      tracking_number: shipment.tracking_number,
      tracking_url: postexTrackingUrl(shipment.tracking_number),
      status: shipment.status,
      order_ref: shipment.order_ref,
      pickup_address_code: shipment.pickup_address_code,
      assigned_at: shipment.assigned_at,
      canceled_at: null,
    })

    return new StepResponse({
      shipment,
      tracking_url: postexTrackingUrl(shipment.tracking_number),
      pickup_addresses: addresses,
    })
  }
)

export const assignPostexOrderWorkflow = createWorkflow(
  "assign-postex-order",
  (input: AssignPostexOrderInput) => {
    const result = assignPostexOrderStep(input)
    return new WorkflowResponse(result)
  }
)
