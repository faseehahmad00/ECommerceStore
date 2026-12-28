import { model } from "@medusajs/framework/utils"

/**
 * A customer's rating of a product they received. Shown on the storefront
 * (and marked up for search engines) only once a staff member approves it.
 */
const ProductReview = model
  .define("product_review", {
    id: model.id({ prefix: "prev" }).primaryKey(),
    product_id: model.text().searchable(),
    customer_id: model.text(),
    order_id: model.text().nullable(),
    rating: model.number(),
    title: model.text().nullable(),
    content: model.text(),
    author_name: model.text(),
    status: model.enum(["pending", "approved", "rejected"]).default("pending"),
    locale: model.text().nullable(),
  })
  .indexes([
    { on: ["product_id", "status"] },
    { on: ["customer_id", "product_id"], unique: true },
  ])

export default ProductReview
