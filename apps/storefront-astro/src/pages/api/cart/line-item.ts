import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/api/cart/line-item"

export const POST = adapt(route.POST)
