import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/llms"

export const GET = adapt(route.GET)
