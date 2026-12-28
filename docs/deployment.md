# Put the store online

You need a machine that is always on, with Docker, at least 4 GB of memory and
about 20 GB of disk space, and a domain. The store uses two addresses, for
example `shop.example.com` for the shop and `admin.shop.example.com` for the admin.

## Public server (automatic HTTPS)

1. In your domain's DNS settings, point both addresses to the server with A
   records.
2. Open ports 80 and 443 in the server's firewall.
3. On the server:

   ```bash
   git clone https://github.com/faseehahmad00/ECommerceStore.git
   cd ECommerceStore
   ./setup.sh
   ```

   Enter `https://shop.example.com` as the web address and choose 1. The Caddy
   web server gets the certificates and renews them.

All other ports are open to the machine itself only.

## Without a public address (Cloudflare Tunnel)

For a computer at home or in the shop.

1. In the Cloudflare dashboard, create a tunnel and copy its token.
2. Add two public hostnames to the tunnel:

   | Hostname | Service |
   | --- | --- |
   | `shop.example.com` | `http://storefront:8000` |
   | `admin.shop.example.com` | `http://backend:9000` |

3. Run `./setup.sh`, enter the web address, choose 2 and paste the token.

## Your own web server

Choose 3 and send the two addresses to `http://127.0.0.1:8000` and
`http://127.0.0.1:9000`. Pass the original `Host` header, set
`X-Forwarded-Proto`, and always overwrite `CF-Connecting-IP` with the visitor's
address: the sign-in limits count attempts by it. [Caddyfile](../Caddyfile) is
an example.

## Change the web address later

Edit `STOREFRONT_URL` and `BACKEND_URL` in `.env`, set `COMPOSE_PROFILES` to
`https`, `tunnel` or nothing, and run:

```bash
docker compose up -d --build
```

Images uploaded before the change keep the old address in their links. Set the
real addresses before you upload many products, or upload those images again.

## Backups

```bash
./scripts/backup.sh
```

saves the database and the uploaded images in `backups/` and deletes backups
older than seven days. Run it every night with `crontab -e`:

```
0 3 * * * /home/you/ECommerceStore/scripts/backup.sh
```

Copy the backups to another machine as well, and keep a copy of `.env`. They
hold customer data, so keep them private.

To restore into a new, empty store:

```bash
docker compose up -d --wait postgres
docker compose stop backend storefront
docker compose exec -T postgres psql -U store -d postgres -c 'DROP DATABASE IF EXISTS store' -c 'CREATE DATABASE store'
gunzip -c backups/database-DATE.sql.gz | docker compose exec -T postgres psql -U store -d store
tar -xzf backups/images-DATE.tar.gz -C apps/backend
docker compose up -d
```

The second command block deletes what is in the store's database now.

## Update

```bash
./scripts/backup.sh
git pull
docker compose up -d --build
```

The backend updates the database when it starts.

## When something is wrong

| Problem | What to do |
| --- | --- |
| A container keeps restarting | `docker compose logs --tail 100 backend` |
| "port is already allocated" | Change `STOREFRONT_PORT`, `BACKEND_PORT`, `POSTGRES_PORT` or `REDIS_PORT` in `.env`. For a local store, change `STOREFRONT_URL` and `BACKEND_URL` to match |
| The shop shows old texts | Save again in Store Front Assets, or `docker compose restart storefront` |
| Forgot the admin password | `docker compose exec backend yarn medusa user -e new@example.com -p a-long-password` makes another account |
| The build stops without a message | The machine is out of memory. Give Docker at least 4 GB |
| No delivery method at checkout | Add the customer's country to a delivery zone in Settings, Locations & Shipping |
