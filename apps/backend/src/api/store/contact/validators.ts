import { z } from "@medusajs/framework/zod"

export const PostStoreContactSchema = z.object({
  name: z.string().trim().min(1).max(200),
  /** Email address or phone number. */
  contact: z.string().trim().min(5).max(200),
  message: z.string().trim().min(1).max(5000),
  /** Hidden field: only programs fill it in. */
  website: z.string().max(500).optional(),
})
