import { z } from "@medusajs/framework/zod"

export const PostAdminPostexSettingsSchema = z.object({
  token: z.string().optional(),
  webhook_header_key: z.string().min(1).optional(),
  webhook_header_value: z.string().optional(),
})

export const PostAdminPostexAssignSchema = z.object({
  pickup_address_code: z.string().min(1).optional(),
})

export const PostAdminPostexShipSchema = z.object({
  /** Required when there is no active PostEx booking (cancelled or never assigned). */
  allow_unassigned: z.boolean().optional(),
})
