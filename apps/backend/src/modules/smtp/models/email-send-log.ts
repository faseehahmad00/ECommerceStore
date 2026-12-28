import { model } from "@medusajs/framework/utils"

const EmailSendLog = model
  .define("email_send_log", {
    id: model.id().primaryKey(),
    send_key: model.text(),
  })
  .indexes([
    {
      on: ["send_key"],
      unique: true,
    },
  ])

export default EmailSendLog
