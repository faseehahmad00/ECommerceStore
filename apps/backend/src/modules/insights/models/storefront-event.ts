import { model } from "@medusajs/framework/utils"

const StorefrontEvent = model.define("storefront_event", {
  id: model.id().primaryKey(),
  visitor_id: model.text(),
  session_id: model.text(),
  type: model.text(),
  path: model.text().nullable(),
  title: model.text().nullable(),
  product_handle: model.text().nullable(),
  product_id: model.text().nullable(),
  variant_id: model.text().nullable(),
  quantity: model.number().nullable(),
  order_id: model.text().nullable(),
  message: model.text().nullable(),
  metadata: model.json().nullable(),
  // Session context, captured once per session by the storefront tracker.
  source: model.text().nullable(),
  medium: model.text().nullable(),
  campaign: model.text().nullable(),
  referrer: model.text().nullable(),
  device: model.text().nullable(),
  locale: model.text().nullable(),
  country: model.text().nullable(),
})

export default StorefrontEvent
