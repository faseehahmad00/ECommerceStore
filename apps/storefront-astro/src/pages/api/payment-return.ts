import { adapt } from "@lib/server/next-server"
import * as route from "@lib/routes/api/payment-return"

export const GET = adapt(route.GET)
