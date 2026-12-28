import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/feeds/google-merchant"

export const GET = adapt(route.GET)
