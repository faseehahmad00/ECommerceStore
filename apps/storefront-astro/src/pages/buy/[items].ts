import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/buy/items"

export const GET = adapt(route.GET)
