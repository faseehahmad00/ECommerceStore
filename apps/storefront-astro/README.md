# Storefront

[Astro](https://astro.build) pages with React for the interactive parts. Setup
is in the [main README](../../README.md).

The name, logos, colours, texts and the publishable API key come from the
backend (`/storefront-config`) while the storefront runs. Only the public web
address is part of the build.

| Folder | Contents |
| --- | --- |
| `src/pages` | Routes. Shop pages start with the country: `/us/store` |
| `src/modules` | Interface, by feature |
| `src/lib/store-config` | The store settings and helpers such as `storeName()` |
| `src/lib/data` | Calls to the backend |
| `src/lib/i18n` | Interface texts in English and Urdu |
| `src/lib/seo` | Page titles, structured data |

```bash
yarn dev
yarn lint
yarn check:types
yarn test:unit
yarn seo:check http://localhost:8000    # against a running shop
```

## Change the look

`src/styles/globals.css` and `tailwind.config.cjs` hold the styles. Colours
named `brand` follow the main colour from Store Front Assets.
