import { addDays, startOfDay } from "../../../lib/storefront-insights"
import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  listOrders,
  type OrderListSort,
} from "../../../lib/order-list-queries"
import { isOrderStatus } from "../../../lib/order-status"

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 120) : undefined
}

/** Simple order list: one status per order, totals per status, mobile friendly. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const pg = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const q = req.query as Record<string, unknown>
  const from = text(q.from)
  const to = text(q.to)
  const status = text(q.status)
  const sort = text(q.sort) as OrderListSort | undefined

  const result = await listOrders(
    pg,
    {
      status: isOrderStatus(status) ? status : undefined,
      q: text(q.q),
      payment: text(q.payment),
      // Dates are days in the store's time zone.
      from: from && DAY_RE.test(from) ? startOfDay(from) : undefined,
      to: to && DAY_RE.test(to) ? new Date(startOfDay(addDays(to, 1)).getTime() - 1) : undefined,
    },
    {
      sort: sort && ["newest", "oldest", "total_desc", "total_asc"].includes(sort) ? sort : "newest",
      limit: Number(q.limit) || 25,
      offset: Number(q.offset) || 0,
    }
  )
  res.setHeader("Cache-Control", "private, no-store")
  res.json(result)
}
