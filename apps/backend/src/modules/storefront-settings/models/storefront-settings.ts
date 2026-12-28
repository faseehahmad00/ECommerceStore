import { model } from "@medusajs/framework/utils"

/** One row holding the storefront settings edited in Admin -> Store Front Assets. */
const StorefrontSettings = model.define("storefront_settings", {
  id: model.id({ prefix: "sfset" }).primaryKey(),
  data: model.json(),
})

export default StorefrontSettings
