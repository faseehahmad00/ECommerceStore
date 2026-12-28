import { Migration } from "@medusajs/framework/mikro-orm/migrations"

/**
 * Session context columns for filtering (source, device, language, country)
 * and composite indexes so dashboard aggregates stay fast as the table grows.
 */
export class Migration20261217090000 extends Migration {
  override async up(): Promise<void> {
    for (const column of [
      "source",
      "medium",
      "campaign",
      "referrer",
      "device",
      "locale",
      "country",
    ]) {
      this.addSql(
        `alter table if exists "storefront_event" add column if not exists "${column}" text null;`
      )
    }
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_storefront_event_created_type" ON "storefront_event" ("created_at", "type") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_storefront_event_type_created" ON "storefront_event" ("type", "created_at") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_storefront_event_product_handle" ON "storefront_event" ("product_handle", "created_at") WHERE deleted_at IS NULL AND product_handle IS NOT NULL;`
    )
  }

  override async down(): Promise<void> {
    this.addSql(`DROP INDEX IF EXISTS "IDX_storefront_event_created_type";`)
    this.addSql(`DROP INDEX IF EXISTS "IDX_storefront_event_type_created";`)
    this.addSql(`DROP INDEX IF EXISTS "IDX_storefront_event_product_handle";`)
    for (const column of [
      "source",
      "medium",
      "campaign",
      "referrer",
      "device",
      "locale",
      "country",
    ]) {
      this.addSql(
        `alter table if exists "storefront_event" drop column if exists "${column}";`
      )
    }
  }
}
