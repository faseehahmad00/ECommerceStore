import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261212010000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table if not exists "storefront_event" ("id" text not null, "visitor_id" text not null, "session_id" text not null, "type" text not null, "path" text null, "title" text null, "product_handle" text null, "product_id" text null, "variant_id" text null, "quantity" numeric null, "order_id" text null, "message" text null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "storefront_event_pkey" primary key ("id"));`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_storefront_event_deleted_at" ON "storefront_event" ("deleted_at") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_storefront_event_created_at" ON "storefront_event" ("created_at") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_storefront_event_type" ON "storefront_event" ("type") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_storefront_event_visitor_id" ON "storefront_event" ("visitor_id") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_storefront_event_session_id" ON "storefront_event" ("session_id") WHERE deleted_at IS NULL;`
    )
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "storefront_event" cascade;`)
  }
}
