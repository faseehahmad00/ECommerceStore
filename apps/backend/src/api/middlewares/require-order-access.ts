import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { verifyOrderConfirmToken } from "../../lib/order-confirm-token"

function extractOrderId(req: MedusaRequest): string | undefined {
  const params = req.params as Record<string, string | undefined>
  return params.id || params.order_id
}

function extractToken(req: MedusaRequest): string | undefined {
  const header = req.get("x-order-confirm-token")
  if (header?.trim()) {
    return header.trim()
  }
  const q = req.query?.token
  if (typeof q === "string" && q.trim()) {
    return q.trim()
  }
  if (Array.isArray(q) && typeof q[0] === "string" && q[0].trim()) {
    return q[0].trim()
  }
  return undefined
}

/**
 * Gate GET /store/orders/:id — require customer ownership or a confirmation token.
 */
export async function requireOrderAccess(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const orderId = extractOrderId(req)
  if (!orderId) {
    res.status(400).json({ message: "Order id is required" })
    return
  }

  const token = extractToken(req)
  if (verifyOrderConfirmToken(orderId, token)) {
    next()
    return
  }

  const actorId = (req as MedusaRequest & { auth_context?: { actor_id?: string } })
    .auth_context?.actor_id

  if (!actorId) {
    res.status(401).json({ message: "Unauthorized" })
    return
  }

  try {
    const orderModule = req.scope.resolve(Modules.ORDER) as {
      retrieveOrder: (
        id: string,
        config?: { select?: string[] }
      ) => Promise<{ customer_id?: string | null }>
    }
    const order = await orderModule.retrieveOrder(orderId, {
      select: ["id", "customer_id"],
    })
    if (order?.customer_id && order.customer_id === actorId) {
      next()
      return
    }
  } catch (error) {
    const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER) as {
      warn?: (msg: string) => void
    }
    logger.warn?.(
      `requireOrderAccess order lookup failed for ${orderId}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }

  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as {
      graph: (opts: {
        entity: string
        fields: string[]
        filters: Record<string, unknown>
      }) => Promise<{ data: Array<{ customer_id?: string | null }> }>
    }
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id"],
      filters: { id: orderId },
    })
    const order = data?.[0]
    if (order?.customer_id && order.customer_id === actorId) {
      next()
      return
    }
  } catch (error) {
    const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER) as {
      warn?: (msg: string) => void
    }
    logger.warn?.(
      `requireOrderAccess query lookup failed for ${orderId}: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }

  res.status(401).json({ message: "Unauthorized" })
}
