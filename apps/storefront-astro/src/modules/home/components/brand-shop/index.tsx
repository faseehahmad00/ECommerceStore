import { useT } from "@lib/i18n"
import type { StoreBrand } from "@lib/data/brands"
import { brandHref } from "@lib/seo/brand"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default function BrandShop({ brands }: { brands: StoreBrand[] }) {
  const t = useT()

  if (!brands.length) {
    return null
  }

  return (
    <section className="border-y border-grey-20 bg-grey-5" aria-labelledby="home-brands">
      <div className="content-container py-10 sm:py-14">
        <div className="mb-6 max-w-2xl sm:mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
            {t("home.brands.eyebrow")}
          </p>
          <h2 id="home-brands" className="mt-2 text-2xl font-semibold text-grey-90">
            {t("home.brands.title")}
          </h2>
          <LocalizedClientLink
            href="/brands"
            className="mt-2 inline-block text-sm font-medium text-brand-700 underline"
          >
            {t("home.brands.all")}
          </LocalizedClientLink>
        </div>
        {/* Wraps on every screen: a sideways-scrolling strip hid most brands on phones. */}
        <ul className="flex flex-wrap gap-2 sm:gap-3">
          {brands.map((brand) => (
            <li key={brand.name}>
              <LocalizedClientLink
                href={brandHref(brand.name)}
                dir="auto"
                className="inline-flex min-h-10 items-center rounded-full border border-grey-20 bg-white px-4 text-sm font-medium text-grey-80 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
              >
                {brand.name}
              </LocalizedClientLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
