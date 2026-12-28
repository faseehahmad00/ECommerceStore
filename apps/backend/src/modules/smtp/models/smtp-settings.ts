import { model } from "@medusajs/framework/utils"

const SmtpSettings = model.define("smtp_settings", {
  id: model.id().primaryKey(),
  host: model.text(),
  port: model.number().default(587),
  username: model.text(),
  password_encrypted: model.text(),
  from_email: model.text(),
  from_name: model.text().default(""),
  secure: model.boolean().default(false),
  order_notification_email: model.text().nullable(),
})

export default SmtpSettings
