import { z } from "@medusajs/framework/zod"

// Limits are loose on purpose: sanitizeStorefrontEvents clips each field to
// its stored size, so one long URL or title must not drop the whole batch.

const metadataValue = z.union([z.string(), z.number(), z.boolean(), z.null()])

export const PostStoreInsightsSchema = z.object({
  events: z
    .array(
      z.object({
        visitor_id: z.string().max(2000),
        session_id: z.string().max(2000),
        type: z.string().max(2000),
        path: z.string().max(2000).nullish(),
        title: z.string().max(2000).nullish(),
        product_handle: z.string().max(2000).nullish(),
        product_id: z.string().max(2000).nullish(),
        variant_id: z.string().max(2000).nullish(),
        quantity: z.number().nullish(),
        order_id: z.string().max(2000).nullish(),
        message: z.string().max(2000).nullish(),
        metadata: z.record(z.string(), metadataValue).nullish(),
        source: z.string().max(2000).nullish(),
        medium: z.string().max(2000).nullish(),
        campaign: z.string().max(2000).nullish(),
        referrer: z.string().max(2000).nullish(),
        device: z.string().max(2000).nullish(),
        locale: z.string().max(2000).nullish(),
        country: z.string().max(2000).nullish(),
      })
    )
    .max(25),
})
