import { useLocale, useT } from "@lib/i18n"
import type { StoreNavCategory } from "@lib/data/store-categories"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default function CategoryShop({ categories }: { categories: StoreNavCategory[] }) {
  const t = useT()
  const ur = useLocale() === "ur"

  if (!categories.length) {
    return null
  }

  return (
    <section className="content-container py-10 sm:py-14" aria-labelledby="home-categories">
      <div className="mb-6 max-w-2xl sm:mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
          {t("home.categories.eyebrow")}
        </p>
        <h2 id="home-categories" className="mt-2 text-2xl font-semibold text-grey-90">
          {t("home.categories.title")}
        </h2>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {categories.map((cat) => (
          <li key={cat.handle}>
            <LocalizedClientLink
              href={cat.href}
              className="flex h-full items-start gap-4 rounded-xl border border-grey-20 bg-white p-4 transition-shadow hover:shadow-md sm:block sm:p-5"
            >
              {cat.imageSrc ? (
                <img
                  src={cat.imageSrc}
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-12 shrink-0 rounded-full bg-white object-cover sm:mb-4 sm:h-14 sm:w-14"
                />
              ) : null}
              <span className="min-w-0">
                <h3 className="text-base font-semibold text-grey-90">{ur ? cat.nameUr : cat.name}</h3>
                {(ur ? cat.descriptionUr : cat.description) ? (
                  <span className="mt-1 line-clamp-3 block text-sm leading-6 text-grey-60 sm:mt-2">
                    {ur ? cat.descriptionUr : cat.description}
                  </span>
                ) : null}
              </span>
            </LocalizedClientLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
