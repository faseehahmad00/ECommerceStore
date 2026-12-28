import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/api/insights"

export const POST = adapt(route.POST)
