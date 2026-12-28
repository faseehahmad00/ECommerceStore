import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/well-known-ucp"

export const GET = adapt(route.GET)
