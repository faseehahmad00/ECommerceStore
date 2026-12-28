import { model } from "@medusajs/framework/utils"

/** A design for social media images: HTML with fields such as `{{title}}`. */
const SocialTemplate = model
  .define("social_template", {
    id: model.id({ prefix: "stmp" }).primaryKey(),
    /** Set on the designs that came with the store, so they can be reset. */
    builtin_key: model.text().nullable(),
    name: model.text().searchable(),
    type: model.enum(["product", "multi", "promo"]),
    html_en: model.text(),
    html_ur: model.text(),
    css: model.text(),
    /** The text posted with the image, with the same fields. */
    caption_en: model.text(),
    caption_ur: model.text(),
    /** Pictures and logos chosen in the editor, by name. See TemplateImages. */
    images: model.json().nullable(),
    is_active: model.boolean().default(true),
    rank: model.number().default(0),
  })
  .indexes([{ on: ["builtin_key"], unique: true, where: "builtin_key IS NOT NULL" }])

export default SocialTemplate
