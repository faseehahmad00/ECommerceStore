import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/ucp/v1/catalog/search"

export const POST = adapt(route.POST)
