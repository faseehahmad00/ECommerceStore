import { z } from "@medusajs/framework/zod"

export const PostAdminSmtpSchema = z.object({
  host: z.string().min(1),
  port: z.coerce.number().int().min(1).max(65535),
  username: z.string().min(1),
  password: z.string().optional(),
  from_email: z.string().email(),
  from_name: z.string().optional(),
  secure: z.boolean().optional(),
  order_notification_email: z
    .union([z.string().email(), z.literal(""), z.null()])
    .optional(),
})

export const PostAdminSmtpTestSchema = z.object({
  to: z.string().email(),
})
