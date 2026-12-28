import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/**
 * The store order API drops `order.metadata`, so the confirmation page could
 * not tell a bank-transfer order from cash on delivery and told prepaid
 * customers to pay the rider. Add back only `metadata.payment_method`; other
 * metadata (such as staff notes) stays private.
 */
export async function exposeOrderPaymentMethod(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const original = res.json.bind(res)
  res.json = ((body: unknown) => {
    const order = (body as { order?: { id?: string; metadata?: Record<string, unknown> | null } })?.order
    if (!order?.id || res.statusCode >= 400) {
      return original(body)
    }
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    void query
      .graph({ entity: "order", fields: ["id", "metadata"], filters: { id: order.id } })
      .then(({ data }) => {
        const method = (data[0] as { metadata?: { payment_method?: unknown } | null } | undefined)
          ?.metadata?.payment_method
        if (typeof method === "string") {
          order.metadata = { ...(order.metadata ?? {}), payment_method: method }
        }
      })
      .catch(() => undefined)
      .finally(() => original(body))
    return res
  }) as typeof res.json
  next()
}
