import { model } from "@medusajs/framework/utils"

const PostexSettings = model.define("postex_settings", {
  id: model.id().primaryKey(),
  token_encrypted: model.text(),
  webhook_header_key: model.text().default("x-postex-webhook"),
  webhook_header_value_encrypted: model.text().nullable(),
})

export default PostexSettings
