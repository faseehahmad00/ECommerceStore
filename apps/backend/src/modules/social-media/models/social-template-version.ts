import { model } from "@medusajs/framework/utils"

/** A template as it was before a change, so the change can be undone. */
const SocialTemplateVersion = model
  .define("social_template_version", {
    id: model.id({ prefix: "stver" }).primaryKey(),
    template_id: model.text(),
    /** The template's own fields, as in TemplateContent. */
    content: model.json(),
    /** The admin user whose change replaced this version. */
    replaced_by: model.text().nullable(),
  })
  .indexes([{ on: ["template_id"] }])

export default SocialTemplateVersion
