import { deleteLineItem } from "@lib/data/cart"
import { trackInsight } from "@lib/insights/track"
import { useRouter } from "@lib/router/navigation"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { Spinner, Trash } from "@medusajs/icons"
import { clx } from "@modules/common/components/ui"
import { useT } from "@lib/i18n"
import { useState } from "react"

const DeleteButton = ({
  id,
  children,
  className,
  productHandle,
  productId,
  variantId,
  quantity,
  "data-testid": testId,
}: {
  id: string
  children?: React.ReactNode
  className?: string
  productHandle?: string | null
  productId?: string | null
  variantId?: string | null
  quantity?: number
  "data-testid"?: string
}) => {
  const router = useRouter()
  const t = useT()
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async (id: string) => {
    setIsDeleting(true)
    await deleteLineItem(id)
      .then(() => {
        notifyCartUpdated()
        trackInsight({
          type: "remove_from_cart",
          product_handle: productHandle || undefined,
          product_id: productId || undefined,
          variant_id: variantId || undefined,
          quantity,
          metadata: { line_id: id },
        })
        // Cart and checkout show server-rendered totals; reload them there.
        if (/\/(cart|checkout)(\/|$)/.test(window.location.pathname)) {
          router.refresh()
        }
      })
      .catch((err) => {
        setIsDeleting(false)
        trackInsight({
          type: "error",
          message:
            err instanceof Error ? err.message : t("cart.removeError"),
          metadata: { line_id: id },
        })
      })
  }

  return (
    <div
      className={clx(
        "flex items-center justify-between text-small-regular",
        className
      )}
    >
      <button
        className="flex gap-x-1 text-ui-fg-subtle hover:text-ui-fg-base cursor-pointer"
        onClick={() => handleDelete(id)}
        data-testid={testId}
      >
        {isDeleting ? <Spinner className="animate-spin" /> : <Trash />}
        <span>{children}</span>
      </button>
    </div>
  )
}

export default DeleteButton
