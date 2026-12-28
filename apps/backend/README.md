# Backend

The [Medusa](https://docs.medusajs.com) server and admin. Setup is in the
[main README](../../README.md).

| Folder | Contents |
| --- | --- |
| `medusa-config.ts` | Reads the main `.env` file and turns on the modules |
| `src/modules/storefront-settings` | Everything under Store Front Assets |
| `src/modules/smtp`, `smtp-notification` | Mail account and sending |
| `src/modules/insights` | Visits and sales figures |
| `src/modules/product-review` | Reviews |
| `src/modules/social-media` | Designs for social media images |
| `src/modules/postex` | PostEx courier (Pakistan). Does nothing until it is turned on |
| `src/api` | API routes. `/storefront-config` gives the storefront its settings |
| `src/admin` | Admin pages |
| `src/migration-scripts` | First region, delivery method and sample products |

```bash
yarn dev          # with the database running, see the main README
yarn lint
yarn test:unit
```

## Add a setting to Store Front Assets

1. Add it to the type, the defaults and, for an image, the image list in
   `src/modules/storefront-settings/config.ts`.
2. Copy that file to `apps/storefront-astro/src/lib/store-config/config.ts`. A
   storefront test fails when the two differ.
3. Add a line to `src/admin/lib/store-front-assets/sections.ts`. The admin page
   draws itself from that list.
4. Read it in the storefront with `storeSettings()` from `@lib/store-config`.

Settings are stored as one JSON value, so this needs no database migration.
