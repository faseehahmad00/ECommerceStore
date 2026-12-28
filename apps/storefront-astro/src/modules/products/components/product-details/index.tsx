import { brandLang, displayBrand, displayCategoryName } from "@lib/util/localized-names"
import { getTranslator } from "@lib/i18n"
import type { SiteLocale } from "@lib/router/locale"
import { getProductBrand, optionLabels } from "@lib/util/catalog"
import { ProductDescription } from "@lib/util/product-description"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import type { HttpTypes } from "@medusajs/types"

type ProductDetailsProps = {
  product: HttpTypes.StoreProduct
  locale: SiteLocale
  /** Text is the English fallback on an Urdu page: mark it lang="en" dir="ltr". */
  englishFallback?: boolean
  /** An Urdu translation exists but has not been reviewed yet: show the notice. */
  translationPending?: boolean
}

/**
 * Description, facts and shipping notes as native <details>, so the text is
 * in the HTML for search engines and works without JavaScript.
 */
export default function ProductDetails({ product, locale, englishFallback, translationPending }: ProductDetailsProps) {
  const t = getTranslator(locale)
  const brand = getProductBrand(product)
  const choices = optionLabels(product)
  const categories = product.categories
    ?.map((c) => (displayCategoryName(c, locale)))
    .join(", ")

  return (
    <div className="divide-y divide-grey-20 border-y border-grey-20">
      <details open className="group py-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-base font-semibold text-grey-90">
          {t("product.details")}
          <span aria-hidden="true" className="transition-transform group-open:rotate-45">+</span>
        </summary>
        <div className="pt-3 text-sm leading-6 text-grey-70">
          {translationPending ? (
            <p className="mb-3 rounded-md bg-amber-50 p-3 text-amber-900">
              {t("product.translationPending")}
            </p>
          ) : null}
          {product.description ? (
            <div
              className="mb-5"
              data-testid="product-description"
              lang={englishFallback ? "en" : undefined}
              dir={englishFallback ? "ltr" : undefined}
            >
              <ProductDescription
                description={product.description}
                title={product.title}
                isolateLtr={locale === "ur" && !englishFallback}
              />
            </div>
          ) : null}
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <dt className="font-semibold text-grey-90">{t("product.brand")}</dt>
              <dd lang={brand ? brandLang(locale, product) : undefined}>{displayBrand(brand, locale, product) || "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-grey-90">{t("product.packing")}</dt>
              <dd>{choices.length ? choices.join(" · ") : "—"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-grey-90">{t("product.category")}</dt>
              <dd>{categories || "—"}</dd>
            </div>
          </dl>
        </div>
      </details>
      <details className="group py-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-base font-semibold text-grey-90">
          {t("product.shipping")}
          <span aria-hidden="true" className="transition-transform group-open:rotate-45">+</span>
        </summary>
        <ul className="grid gap-2 pt-3 text-sm leading-6">
          {(["shipping", "returns"] as const).map((page) => (
            <li key={page}>
              <LocalizedClientLink href={`/${page}`} className="text-brand-700 underline">
                {t(page === "shipping" ? "page.shippingInfo" : "page.returnPolicy")}
              </LocalizedClientLink>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
