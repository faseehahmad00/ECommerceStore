import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/ucp/mcp"

export const POST = adapt(route.POST)
export const GET = adapt(route.GET)
