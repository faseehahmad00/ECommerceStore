import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Label, Text, toast } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import type { DetailWidgetProps, AdminPromotion } from "@medusajs/framework/types"

const MAX_CAP_KEY = "max_discount_amount"

function readMaxCap(
  metadata: Record<string, unknown> | null | undefined
): number | null {
  if (!metadata) {
    return null
  }
  const raw = metadata[MAX_CAP_KEY]
  if (raw === null || raw === undefined || raw === "") {
    return null
  }
  const value = typeof raw === "number" ? raw : Number(String(raw).trim())
  if (!Number.isFinite(value) || value <= 0) {
    return null
  }
  return value
}

const PromotionMaxCapWidget = ({
  data,
}: DetailWidgetProps<AdminPromotion>) => {
  const isPercentage = data.application_method?.type === "percentage"
  const initialCap = useMemo(
    () => readMaxCap(data.metadata as Record<string, unknown>),
    [data.metadata]
  )
  const [value, setValue] = useState(initialCap != null ? String(initialCap) : "")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setValue(initialCap != null ? String(initialCap) : "")
  }, [initialCap])

  if (!isPercentage) {
    return null
  }

  const onSave = async () => {
    setSaving(true)
    try {
      const trimmed = value.trim()
      const maxDiscountAmount = trimmed === "" ? null : Number(trimmed)

      if (
        maxDiscountAmount !== null &&
        (!Number.isFinite(maxDiscountAmount) || maxDiscountAmount <= 0)
      ) {
        throw new Error("Enter a positive amount, or leave blank for no cap")
      }

      const metadata: Record<string, unknown> = {
        ...((data.metadata as Record<string, unknown>) || {}),
      }
      if (maxDiscountAmount == null) {
        delete metadata[MAX_CAP_KEY]
      } else {
        metadata[MAX_CAP_KEY] = maxDiscountAmount
      }

      const response = await fetch(`/admin/promotions/${data.id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metadata,
          additional_data: {
            max_discount_amount: maxDiscountAmount,
          },
        }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(body?.message || "Failed to save max cap")
      }
      toast.success(
        maxDiscountAmount == null
          ? "Max discount cap cleared"
          : `Max discount cap set to ${maxDiscountAmount}`
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save max cap"
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h2">Max discount cap</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Optional ceiling, in the store's currency, for this percentage coupon (e.g. 10% off, max
            500). Leave blank for no cap.
          </Text>
        </div>
        <Button size="small" onClick={onSave} isLoading={saving}>
          Save
        </Button>
      </div>
      <div className="flex flex-col gap-2 px-6 py-4">
        <Label htmlFor="promotion-max-cap">Max cap</Label>
        <Input
          id="promotion-max-cap"
          type="number"
          min={0}
          step="any"
          placeholder="e.g. 500"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "promotion.details",
})

export default PromotionMaxCapWidget
