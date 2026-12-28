import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261126010000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table if exists "smtp_settings" add column if not exists "order_notification_email" text null;`
    )
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table if exists "smtp_settings" drop column if exists "order_notification_email";`
    )
  }
}
