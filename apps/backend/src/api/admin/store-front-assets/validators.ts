import { z } from "@medusajs/framework/zod"

/**
 * The shape is checked field by field in the settings module, which drops
 * unknown keys and explains problems in words the shop owner can act on.
 */
export const PostAdminStoreFrontAssetsSchema = z.object({
  settings: z.record(z.string(), z.unknown()),
})

export type PostAdminStoreFrontAssets = z.infer<typeof PostAdminStoreFrontAssetsSchema>
