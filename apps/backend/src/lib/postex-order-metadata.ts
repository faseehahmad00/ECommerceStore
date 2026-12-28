import { Modules } from "@medusajs/framework/utils"

type ContainerLike = {
  resolve: (key: string) => unknown
}

export async function mergeOrderPostexMetadata(
  container: ContainerLike,
  orderId: string,
  patch: Record<string, unknown>
): Promise<void> {
  const orderModule = container.resolve(Modules.ORDER) as {
    retrieveOrder: (
      id: string,
      config?: { select?: string[] }
    ) => Promise<{ id: string; metadata?: Record<string, unknown> | null }>
    updateOrders: (
      id: string,
      data: { metadata: Record<string, unknown> }
    ) => Promise<unknown>
  }

  const order = await orderModule.retrieveOrder(orderId, {
    select: ["id", "metadata"],
  })
  const metadata =
    order.metadata && typeof order.metadata === "object"
      ? { ...order.metadata }
      : {}
  const prevPostex =
    metadata.postex && typeof metadata.postex === "object"
      ? { ...(metadata.postex as Record<string, unknown>) }
      : {}

  await orderModule.updateOrders(orderId, {
    metadata: {
      ...metadata,
      postex: {
        ...prevPostex,
        ...patch,
      },
    },
  })
}
