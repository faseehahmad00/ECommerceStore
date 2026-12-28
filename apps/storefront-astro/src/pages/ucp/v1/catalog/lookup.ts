import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/ucp/v1/catalog/lookup"

export const POST = adapt(route.POST)
