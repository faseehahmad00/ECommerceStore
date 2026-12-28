import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/ucp/v1/cart/_cartId"

export const GET = adapt(route.GET)
export const PUT = adapt(route.PUT)
export const DELETE = adapt(route.DELETE)
