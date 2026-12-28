import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/ucp/v1/checkout-sessions/_id/complete"

export const POST = adapt(route.POST)
