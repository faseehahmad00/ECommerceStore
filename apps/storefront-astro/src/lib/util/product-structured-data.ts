import { brandHref } from "@lib/seo/brand"
import { HttpTypes } from "@medusajs/types"
import { getProductBrand } from "./catalog"
import { isVariantInStock } from "./inventory"
import { firstTwoSentences } from "./product-description"
import { storeName } from "@lib/store-config"
import {
  buildReturnPolicy,
  buildShippingDetails,
  getRegionPolicies,
} from "./store-policies"

const SCHEMA_IN_STOCK = "https://schema.org/InStock"
const SCHEMA_OUT_OF_STOCK = "https://schema.org/OutOfStock"

export const getPricedVariants = (product: HttpTypes.StoreProduct) =>
  (product.variants ?? []).filter(
    (variant) => variant.calculated_price?.calculated_amount != null
  )

export const buildProductStructuredData = ({
  product,
  region,
  countryCode,
  productUrl,
}: {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
  productUrl: string
}) => {
  const currency = region.currency_code.toUpperCase()
  const images = (product.images ?? [])
    .map((image) => image.url)
    .filter(Boolean)
  if (!images.length && product.thumbnail) {
    images.push(product.thumbnail)
  }
  const description = firstTwoSentences(
    product.description,
    product.title || storeName()
  )
  const brand = getProductBrand(product)
  const brandNode = brand ? { "@type": "Brand", name: brand } : undefined
  const policies = getRegionPolicies(region)
  const optionTitles = new Map(
    (product.options ?? []).map((option) => [option.id, option.title])
  )
  const origin = productUrl.replace(/\/products\/.*$/, "")
  const crumbItems: Array<{
    "@type": "ListItem"
    position: number
    name: string
    item: string
  }> = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: origin || "/",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Store",
      item: `${origin}/store`,
    },
  ]
  if (brand) {
    crumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: brand,
      item: `${origin}${brandHref(brand)}`,
    })
  }
  crumbItems.push({
    "@type": "ListItem",
    position: crumbItems.length + 1,
    name: product.title || storeName(),
    item: productUrl,
  })
  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: crumbItems,
  }

  const buildOffer = (variant: HttpTypes.StoreProductVariant, url: string) => ({
    "@type": "Offer",
    url,
    sku: variant.sku || undefined,
    price: variant.calculated_price!.calculated_amount!.toFixed(2),
    priceCurrency: currency,
    availability: isVariantInStock(variant)
      ? SCHEMA_IN_STOCK
      : SCHEMA_OUT_OF_STOCK,
    itemCondition: "https://schema.org/NewCondition",
    ...(policies
      ? {
          shippingDetails: buildShippingDetails(policies, countryCode, currency),
          hasMerchantReturnPolicy: buildReturnPolicy(policies, countryCode),
        }
      : {}),
  })

  const variants = getPricedVariants(product)

  const productNode =
    variants.length <= 1
      ? {
          "@type": "Product",
          name: product.title,
          description,
          image: images,
          brand: brandNode,
          sku: variants[0]?.sku || undefined,
          url: productUrl,
          offers: variants[0] ? buildOffer(variants[0], productUrl) : undefined,
        }
      : {
          "@type": "ProductGroup",
          name: product.title,
          description,
          image: images,
          brand: brandNode,
          url: productUrl,
          productGroupID: product.id,
          variesBy: (product.options ?? []).map((option) => option.title),
          hasVariant: variants.map((variant) => {
            const variantUrl = `${productUrl}?v_id=${variant.id}`
            return {
              "@type": "Product",
              name: `${product.title} - ${variant.title}`,
              sku: variant.sku || undefined,
              image: variant.images?.[0]?.url || images[0],
              additionalProperty: (variant.options ?? []).map((value) => ({
                "@type": "PropertyValue",
                name: optionTitles.get(value.option_id ?? ""),
                value: value.value,
              })),
              offers: buildOffer(variant, variantUrl),
            }
          }),
        }

  return {
    "@context": "https://schema.org",
    "@graph": [productNode, breadcrumb],
  }
}

/** Serializes JSON-LD for a `<script>` tag without allowing `</script>` breakouts. */
export const toJsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c")
