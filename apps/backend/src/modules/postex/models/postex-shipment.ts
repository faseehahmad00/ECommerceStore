import { model } from "@medusajs/framework/utils"

/**
 * Local record of a Medusa order booked on PostEx.
 * Used for webhook / cancel lookup without scanning all order metadata.
 */
const PostexShipment = model.define("postex_shipment", {
  id: model.id().primaryKey(),
  order_id: model.text().searchable(),
  tracking_number: model.text().searchable(),
  order_ref: model.text(),
  pickup_address_code: model.text().nullable(),
  status: model.text().nullable(),
  status_code: model.text().nullable(),
  status_history: model.text().nullable(),
  last_payload: model.text().nullable(),
  assigned_at: model.dateTime(),
  canceled_at: model.dateTime().nullable(),
})

export default PostexShipment
