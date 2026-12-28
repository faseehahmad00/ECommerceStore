import { z } from "@medusajs/framework/zod"

const html = z.string().max(500_000)

const image = z.object({
  src: z
    .string()
    .max(2000)
    .regex(/^(https?:\/\/|\/)/, "A picture needs a web address")
    .optional(),
  size: z.number().min(10).max(400).optional(),
  x: z.number().min(-2000).max(2000).optional(),
  y: z.number().min(-2000).max(2000).optional(),
  width: z.number().min(1).max(4000).optional(),
})

export const PostAdminSocialTemplateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  type: z.enum(["product", "multi", "promo"]),
  html_en: html,
  html_ur: html,
  css: html,
  caption_en: z.string().max(5000),
  caption_ur: z.string().max(5000),
  images: z.record(z.string().regex(/^[a-z0-9-]{1,60}$/), image).nullable().optional(),
  is_active: z.boolean().optional(),
  rank: z.number().int().optional(),
})

export const PostAdminSocialTemplateUpdateSchema = PostAdminSocialTemplateSchema.partial()

export const PostAdminProductsPostedSchema = z.object({
  product_ids: z.array(z.string().min(1)).min(1).max(1000),
  posted: z.boolean(),
})

const words = z.object({
  title: z.string().trim().max(200),
  brand: z.string().trim().max(100),
  pack: z.string().trim().max(100),
})

export const PostAdminSocialWordsSchema = z.object({
  words: z.object({ en: words.optional(), ur: words.optional() }).nullable(),
})

export type PostAdminSocialWords = z.infer<typeof PostAdminSocialWordsSchema>
export type PostAdminSocialTemplate = z.infer<typeof PostAdminSocialTemplateSchema>
export type PostAdminSocialTemplateUpdate = z.infer<typeof PostAdminSocialTemplateUpdateSchema>
export type PostAdminProductsPosted = z.infer<typeof PostAdminProductsPostedSchema>
