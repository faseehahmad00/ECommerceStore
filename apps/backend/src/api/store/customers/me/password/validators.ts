import { z } from "@medusajs/framework/zod"

export const PostStoreCustomerPasswordSchema = z.object({
  old_password: z.string().min(1),
  password: z.string().min(8).max(200),
})

export type PostStoreCustomerPasswordType = z.infer<typeof PostStoreCustomerPasswordSchema>
