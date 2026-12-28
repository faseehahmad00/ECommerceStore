import { Text } from "@modules/common/components/ui"
import { useLocale } from "@lib/i18n"
import { getProductPrice } from "@lib/util/get-product-price"
import {
  getProductBrand,
  optionLabels,
} from "@lib/util/catalog"
import { productImageAlt } from "@lib/seo/product-image-alt"
import { brandLang, displayBrand } from "@lib/util/localized-names"
import { displayTitle, titleLang } from "@lib/util/translation-status"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "../thumbnail"
import PreviewPrice from "./price"

export default function ProductPreview({
  product,
  isFeatured: _isFeatured,
  region: _region,
  priority = false,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
  priority?: boolean
}) {
  const { cheapestPrice } = getProductPrice({
    product,
  })
  const locale = useLocale()
  const brand = getProductBrand(product)
  const title = displayTitle(product, locale)
  const choices = optionLabels(product)

  return (
    <LocalizedClientLink
      href={`/products/${product.handle}`}
      prefetch={false}
      className="group block"
    >
      <div data-testid="product-wrapper">
        <Thumbnail
          thumbnail={product.thumbnail}
          images={product.images}
          alt={productImageAlt(product, 0, locale)}
          size="square"
          priority={priority}
          className="rounded-lg border border-grey-20 bg-white p-2 shadow-none"
        />
        <div className="mt-3 space-y-1">
          {brand ? (
            <p className="text-xs font-medium uppercase tracking-wide text-brand-600" lang={brandLang(locale, product)}>
              {displayBrand(brand, locale, product)}
            </p>
          ) : null}
          <Text className="line-clamp-2 text-sm font-medium text-grey-90" data-testid="product-title" lang={titleLang(product, locale)} dir={titleLang(product, locale) === "ur" ? undefined : "auto"}>
            {title}
          </Text>
          {choices.length ? (
            <p className="line-clamp-1 text-xs text-grey-50">
              {choices.join(" · ")}
            </p>
          ) : null}
          <div className="pt-0.5">
            {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
          </div>
        </div>
      </div>
    </LocalizedClientLink>
  )
}
