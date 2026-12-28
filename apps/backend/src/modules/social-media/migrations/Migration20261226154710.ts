import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261226154710 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "social_template" drop constraint if exists "social_template_builtin_key_unique";`);
    this.addSql(`alter table if exists "social_product" drop constraint if exists "social_product_product_id_unique";`);
    this.addSql(`create table if not exists "social_product" ("id" text not null, "product_id" text not null, "posted_at" timestamptz null, "words" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "social_product_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_social_product_deleted_at" ON "social_product" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_social_product_product_id_unique" ON "social_product" ("product_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "social_template" ("id" text not null, "builtin_key" text null, "name" text not null, "type" text check ("type" in ('product', 'multi', 'promo')) not null, "html_en" text not null, "html_ur" text not null, "css" text not null, "caption_en" text not null, "caption_ur" text not null, "images" jsonb null, "is_active" boolean not null default true, "rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "social_template_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_social_template_deleted_at" ON "social_template" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_social_template_builtin_key_unique" ON "social_template" ("builtin_key") WHERE builtin_key IS NOT NULL AND deleted_at IS NULL;`);

    this.addSql(`create table if not exists "social_template_version" ("id" text not null, "template_id" text not null, "content" jsonb not null, "replaced_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "social_template_version_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_social_template_version_deleted_at" ON "social_template_version" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_social_template_version_template_id" ON "social_template_version" ("template_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "social_product" cascade;`);

    this.addSql(`drop table if exists "social_template" cascade;`);

    this.addSql(`drop table if exists "social_template_version" cascade;`);
  }

}
