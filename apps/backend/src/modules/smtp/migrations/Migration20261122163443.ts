import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261122163443 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "email_send_log" drop constraint if exists "email_send_log_send_key_unique";`);
    this.addSql(`create table if not exists "email_send_log" ("id" text not null, "send_key" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "email_send_log_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_email_send_log_deleted_at" ON "email_send_log" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_email_send_log_send_key_unique" ON "email_send_log" ("send_key") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "smtp_settings" ("id" text not null, "host" text not null, "port" integer not null default 587, "username" text not null, "password_encrypted" text not null, "from_email" text not null, "from_name" text not null default '', "secure" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "smtp_settings_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_smtp_settings_deleted_at" ON "smtp_settings" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "email_send_log" cascade;`);

    this.addSql(`drop table if exists "smtp_settings" cascade;`);
  }

}
