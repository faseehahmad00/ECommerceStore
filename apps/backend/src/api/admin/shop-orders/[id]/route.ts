import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { currentOrderStatus } from "../../../../lib/order-actions"
import { NEXT_STATUSES } from "../../../../lib/order-status"
import { POSTEX_MODULE } from "../../../../modules/postex"
import type PostexModuleService from "../../../../modules/postex/service"
import { postexTrackingUrl } from "../../../../modules/postex/utils/tracking-url"

/** Everything the simplified order page shows, in one request. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)
  const id = req.params.id

  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "created_at",
      "email",
      "currency_code",
      "metadata",
      "customer_id",
      "total",
      "subtotal",
      "item_subtotal",
      "shipping_total",
      "discount_total",
      "tax_total",
      "items.id",
      "items.title",
      "items.subtitle",
      "items.thumbnail",
      "items.quantity",
      "items.unit_price",
      "items.total",
      "items.product_handle",
      "items.variant_title",
      "shipping_address.first_name",
      "shipping_address.last_name",
      "shipping_address.phone",
      "shipping_address.address_1",
      "shipping_address.address_2",
      "shipping_address.city",
      "shipping_address.province",
      "shipping_address.postal_code",
      "shipping_methods.name",
      "promotions.code",
    ],
    filters: { id },
  })
  const order = data?.[0] as Record<string, any> | undefined
  if (!order) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Order not found")
  }

  const [status, shipment] = await Promise.all([
    currentOrderStatus(req.scope, id),
    postex.getLatestShipmentForOrder(id).catch(() => null),
  ])
  const metadata = (order.metadata || {}) as Record<string, unknown>

  res.setHeader("Cache-Control", "private, no-store")
  res.json({
    order: {
      id: order.id,
      display_id: order.display_id,
      created_at: order.created_at,
      email: order.email,
      customer_id: order.customer_id,
      currency_code: order.currency_code,
      payment_method: (metadata.payment_method as string) || "cod",
      notes: (metadata.notes as string) || null,
      totals: {
        items: Number(order.item_subtotal ?? order.subtotal ?? 0),
        shipping: Number(order.shipping_total ?? 0),
        discount: Number(order.discount_total ?? 0),
        tax: Number(order.tax_total ?? 0),
        total: Number(order.total ?? 0),
      },
      items: (order.items || []).map((item: Record<string, any>) => ({
        id: item.id,
        title: item.title,
        variant: item.variant_title || item.subtitle || null,
        thumbnail: item.thumbnail || null,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        total: Number(item.total),
        product_handle: item.product_handle || null,
      })),
      address: order.shipping_address || null,
      shipping_method: order.shipping_methods?.[0]?.name || null,
      promo_codes: (order.promotions || []).map((p: { code?: string }) => p.code).filter(Boolean),
      history: Array.isArray(metadata.store_status_history) ? metadata.store_status_history : [],
    },
    status,
    next_statuses: NEXT_STATUSES[status],
    postex: shipment
      ? {
          tracking_number: shipment.tracking_number,
          tracking_url: postexTrackingUrl(shipment.tracking_number),
          status: shipment.canceled_at ? "Cancelled" : shipment.status,
          active: !shipment.canceled_at,
          assigned_at: shipment.assigned_at,
        }
      : null,
    courier: customCourier(metadata.store_courier),
  })
}

function customCourier(value: unknown) {
  if (!value || typeof value !== "object") return null
  const c = value as Record<string, unknown>
  if (typeof c.name !== "string" || typeof c.tracking_number !== "string") return null
  return {
    name: c.name,
    tracking_number: c.tracking_number,
    tracking_url: typeof c.tracking_url === "string" && c.tracking_url ? c.tracking_url : null,
    added_at: typeof c.added_at === "string" ? c.added_at : null,
  }
}
