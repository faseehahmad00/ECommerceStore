import { storeTimezone, withStore } from "../lib/store-context"
import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminProduct, DetailWidgetProps } from "@medusajs/framework/types"
import { Button, Container, Heading, Label, Switch, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import { errorText, listProducts, setPosted, type SocialProduct } from "../lib/social/api"
import { ProductImageModal } from "../lib/social/product-image-modal"

const ProductSocialMediaWidget = ({ data }: DetailWidgetProps<AdminProduct>) => {
  const [product, setProduct] = useState<SocialProduct | null>(null)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(
    () =>
      listProducts({ id: data.id }).then(
        ({ products }) => setProduct(products[0] ?? null),
        (error) => toast.error(errorText(error))
      ),
    [data.id]
  )
  useEffect(() => {
    void load()
  }, [load, data.updated_at])

  const toggle = async (posted: boolean) => {
    setSaving(true)
    try {
      await setPosted([data.id], posted)
      await load()
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Social media</Heading>
        <Button size="small" variant="secondary" disabled={!product} onClick={() => setOpen(true)}>
          Make image
        </Button>
      </div>
      <div className="flex items-center justify-between gap-x-4 px-6 py-4">
        <div>
          <Label htmlFor="social-posted" size="small" weight="plus">Posted on social media</Label>
          <Text size="small" className="text-ui-fg-subtle">
            {product?.posted_at
              ? `Since ${new Date(product.posted_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: storeTimezone() })}`
              : "Not posted yet"}
          </Text>
        </div>
        <Switch
          id="social-posted"
          checked={Boolean(product?.posted_at)}
          disabled={!product || saving}
          onCheckedChange={(checked) => void toggle(checked)}
        />
      </div>
      {open && product ? (
        <ProductImageModal products={[product]} onClose={() => setOpen(false)} onChange={() => void load()} />
      ) : null}
    </Container>
  )
}

export const config = defineWidgetConfig({ zone: "product.details.side.before" })

const Page = withStore(ProductSocialMediaWidget)

export default Page
