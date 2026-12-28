import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261203000000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table if not exists "postex_settings" ("id" text not null, "token_encrypted" text not null, "webhook_header_key" text not null default 'x-postex-webhook', "webhook_header_value_encrypted" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "postex_settings_pkey" primary key ("id"));`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_postex_settings_deleted_at" ON "postex_settings" ("deleted_at") WHERE deleted_at IS NULL;`
    )

    this.addSql(
      `create table if not exists "postex_shipment" ("id" text not null, "order_id" text not null, "tracking_number" text not null, "order_ref" text not null, "pickup_address_code" text null, "status" text null, "status_code" text null, "status_history" text null, "last_payload" text null, "assigned_at" timestamptz not null, "canceled_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "postex_shipment_pkey" primary key ("id"));`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_postex_shipment_deleted_at" ON "postex_shipment" ("deleted_at") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_postex_shipment_order_id" ON "postex_shipment" ("order_id") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_postex_shipment_tracking_number" ON "postex_shipment" ("tracking_number") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_postex_shipment_order_ref" ON "postex_shipment" ("order_ref") WHERE deleted_at IS NULL;`
    )
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "postex_shipment" cascade;`)
    this.addSql(`drop table if exists "postex_settings" cascade;`)
  }
}
