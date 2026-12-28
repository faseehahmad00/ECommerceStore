# ECommerceStore

A complete online shop that you can make your own without writing code: a fast
storefront, an admin, and a database, all started with one script. The name,
logos, colours, images, contact details, page texts and payment methods are set
in the admin under **Store Front Assets**.

Built with [Medusa](https://medusajs.com) (shop server and admin) and
[Astro](https://astro.build) (storefront).

## What you get

- Product pages, categories, brands, search with filters, cart, checkout as a
  guest or with an account, order tracking, reviews and a contact form
- Cash on delivery and bank transfer, with an optional discount for bank transfer
- An admin for products, stock, orders, prices, delivery, promotions and customers
- Extra admin pages: Store Front Assets, Email, Insights (visits and sales),
  Product Reviews, Shop Orders, Social Media images, and the PostEx courier for
  shops in Pakistan
- Order and account emails with your logo, through any SMTP mail account
- Sitemap, structured data, share images, Google Merchant feed
- Any country and currency, and an optional second language: Urdu, right to left

## Set up your store

You need [Docker](https://docs.docker.com/get-docker/) with Compose v2, about
4 GB of free memory and 10 GB of disk space. It runs on macOS and Linux. On
Windows, use [WSL](https://docs.docker.com/desktop/features/wsl/).

```bash
git clone https://github.com/faseehahmad00/ECommerceStore.git
cd ECommerceStore
./setup.sh
```

The script asks for the store name, country, currency, your email address and a
web address. Keep the suggested web address to try the store on your computer.
It then makes the secret keys, starts everything and creates your admin account.
The first start takes several minutes.

| | Address |
| --- | --- |
| Shop | http://localhost:8000 |
| Admin | http://localhost:9000/app |

### Then, in the admin

1. **Store Front Assets**: upload your logo and images, choose a colour, fill in
   your contact details and write the page texts. Press Save, and the shop
   changes within seconds.
2. **Products**: replace the three sample products with yours.
3. **Settings, Locations & Shipping**: set your delivery prices. The sample
   price is 5 in your currency.
4. **Email**: enter your mail account, so customers get order emails and the
   contact form reaches you.
5. **Settings, Tax Regions**: set your tax rate, if you charge tax.

[docs/configuration.md](docs/configuration.md) explains every setting.
[docs/deployment.md](docs/deployment.md) shows how to put the shop online with
your own domain, make backups and update.

## Everyday commands

```bash
docker compose ps                     # is everything running?
docker compose logs -f backend        # server messages
docker compose stop                   # stop; nothing is lost
docker compose up -d                  # start again
docker compose up -d --build          # after changing code or .env
```

`docker compose down -v` deletes the database. Make a
[backup](docs/deployment.md#backups) first.

## Change the code

Needs Node.js 22 (the version in [.nvmrc](.nvmrc)), Yarn 1 and Docker.

```bash
./setup.sh --dev                      # writes .env, starts the database and Redis
yarn install
yarn db:setup                         # creates the tables and the sample shop
yarn admin:create you@example.com a-long-password
yarn dev                              # shop on port 8000, admin on port 9000
```

```
setup.sh, .env.template    setup and all server settings
docker-compose.yml         database, Redis, backend, storefront, HTTPS
apps/backend               Medusa server and admin
apps/storefront-astro      storefront
docs                       guides
scripts/backup.sh          database and image backup
ops/uptime-worker          optional: emails you when the shop is down
```

More: [backend](apps/backend/README.md),
[storefront](apps/storefront-astro/README.md),
[rules for contributors and coding agents](AGENTS.md).

## Limits to know about

- The checkout takes cash on delivery and bank transfer. Card payments need a
  Medusa payment provider and some work on the checkout form.
- The policy pages start empty. Write your own, and have someone who knows the
  rules in your country check them.

## Licence

[MIT](LICENSE). The bundled fonts have their own licences, listed in
[docs/third-party.md](docs/third-party.md).
