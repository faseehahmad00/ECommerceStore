import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/api/revalidate"

export const POST = adapt(route.POST)
