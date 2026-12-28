import { model } from "@medusajs/framework/utils"

/** What social media needs to know about a product. No row means never posted. */
const SocialProduct = model
  .define("social_product", {
    id: model.id({ prefix: "sprod" }).primaryKey(),
    product_id: model.text(),
    /** When it was posted; empty when it has not been. */
    posted_at: model.dateTime().nullable(),
    /** Name, brand and pack as a person corrected them for the images. */
    words: model.json().nullable(),
  })
  .indexes([{ on: ["product_id"], unique: true }])

export default SocialProduct
