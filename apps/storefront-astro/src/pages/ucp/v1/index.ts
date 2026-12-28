import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/ucp/v1"

export const GET = adapt(route.GET)
export const POST = adapt(route.POST)
