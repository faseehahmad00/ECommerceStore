# Uptime check (optional)

A free Cloudflare Worker that opens the shop and the admin every five minutes.
It runs outside your server, so it also notices when the server is off. A check
fails only when two tries, 20 seconds apart, both fail.

1. Put your two addresses in `wrangler.jsonc`.
2. Deploy: `npx wrangler deploy`
3. In the Cloudflare dashboard, open the Worker's Issues page and add an
   automation that emails you when an issue is found.

Open the Worker's address to run the checks by hand.
