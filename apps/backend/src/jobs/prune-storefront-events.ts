import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/** Raw storefront events older than this are deleted. Orders are untouched. */
const RETENTION_DAYS = Number(process.env.INSIGHTS_RETENTION_DAYS) || 400

/** Nightly: keep the analytics table bounded so dashboard queries stay fast. */
export default async function pruneStorefrontEventsJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  try {
    let total = 0
    // Small batches so the delete never locks the table for long.
    for (let i = 0; i < 200; i++) {
      const result = await pg.raw(
        `DELETE FROM storefront_event WHERE id IN (
          SELECT id FROM storefront_event
          WHERE deleted_at IS NULL AND created_at < now() - (? || ' days')::interval
          LIMIT 5000
        )`,
        [String(RETENTION_DAYS)]
      )
      const deleted = Number(result?.rowCount) || 0
      total += deleted
      if (deleted < 5000) {
        break
      }
    }
    if (total) {
      logger.info(`Pruned ${total} storefront events older than ${RETENTION_DAYS} days.`)
    }
  } catch (error) {
    logger.error(
      `Storefront event prune failed: ${error instanceof Error ? error.message : String(error)}`
    )
  }
}

export const config = {
  name: "prune-storefront-events",
  // 22:30 UTC
  schedule: "30 22 * * *",
}
