import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/ucp/v1/checkout-sessions/_id"

export const GET = adapt(route.GET)
export const PUT = adapt(route.PUT)
