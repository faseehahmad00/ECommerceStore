import { withStore } from "../lib/store-context"
import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Text, toast } from "@medusajs/ui"
import { useState } from "react"
import type { DetailWidgetProps, AdminPromotion } from "@medusajs/framework/types"
import { PromoImageModal } from "../lib/social/promo-image-modal"

async function fetchPromotion(id: string): Promise<AdminPromotion> {
  const response = await fetch(
    `/admin/promotions/${id}?fields=*application_method,*campaign,+metadata,+limit,+code,+status`,
    { credentials: "include" }
  )
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(body?.message || "Failed to load promotion")
  }
  return body.promotion as AdminPromotion
}

const PromotionVoucherWidget = ({
  data,
}: DetailWidgetProps<AdminPromotion>) => {
  const [open, setOpen] = useState(false)
  const [markingOneTime, setMarkingOneTime] = useState(false)

  const isOneTime =
    data.limit === 1 ||
    (data.metadata as Record<string, unknown> | null | undefined)?.one_time ===
      true

  const onMarkOneTime = async () => {
    setMarkingOneTime(true)
    try {
      const current = await fetchPromotion(data.id)
      const metadata = {
        ...((current.metadata as Record<string, unknown> | null) || {}),
        one_time: true,
      }
      const response = await fetch(`/admin/promotions/${data.id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: 1, metadata }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(body?.message || "Failed to mark as one-time")
      }
      toast.success("Promotion set to one-time use (limit 1)")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to mark as one-time"
      )
    } finally {
      setMarkingOneTime(false)
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h2">Promo image</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Choose a design and download it in English or Urdu. The end date and
            conditions come from this discount.
          </Text>
        </div>
        <Button
          size="small"
          onClick={() => setOpen(true)}
          disabled={!data.code}
        >
          Make image
        </Button>
      </div>
      <div className="flex items-center justify-between gap-4 px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          {isOneTime
            ? "This voucher is one-time use (limit 1)."
            : "Tip: mark as one-time to set usage limit 1, or set a campaign end date for expiry and a max discount cap on percentage vouchers."}
        </Text>
        {!isOneTime ? (
          <Button
            size="small"
            variant="secondary"
            onClick={onMarkOneTime}
            isLoading={markingOneTime}
          >
            Mark as one-time
          </Button>
        ) : null}
      </div>
      {open ? (
        <PromoImageModal promotionId={data.id} onClose={() => setOpen(false)} />
      ) : null}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "promotion.details",
})

const Page = withStore(PromotionVoucherWidget)

export default Page
