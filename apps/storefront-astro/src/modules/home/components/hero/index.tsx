import { useLocale, useT } from "@lib/i18n"
import { localized, storeLogo, storeName, storeSettings } from "@lib/store-config"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import HomeSearch from "@modules/home/components/home-search"
import StoreLogo from "@modules/layout/components/store-logo"

/** First thing on the home page. All texts and pictures: Store Front Assets. */
const Hero = () => {
  const t = useT()
  const locale = useLocale()
  const { home, business, urdu } = storeSettings()
  const title = localized(home.title, urdu.home_title, locale) || storeName()
  const text =
    localized(home.text, urdu.home_text, locale) ||
    localized(business.tagline, urdu.tagline, locale)
  const buttonLabel = locale === "ur" ? t("shell.allProducts") : home.button_label

  return (
    <section className="border-b border-grey-20 bg-[var(--hero-background)]">
      <div className="content-container py-8 sm:py-14 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="max-w-xl">
            {home.eyebrow && locale === "en" ? (
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                {home.eyebrow}
              </p>
            ) : null}
            {storeLogo("hero") && !home.hero_image ? (
              <StoreLogo
                variant="hero"
                href={null}
                imgClassName="mt-4 max-h-24 sm:max-h-36"
                priority
              />
            ) : null}
            <h1 className="mt-4 text-3xl font-semibold leading-tight text-grey-90 sm:text-4xl">
              {title}
            </h1>
            {text ? (
              <p className="mt-4 text-base leading-7 text-grey-60 sm:text-lg">{text}</p>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              {buttonLabel ? (
                <LocalizedClientLink
                  href={home.button_href || "/store"}
                  className="contrast-btn inline-flex min-h-11 items-center"
                >
                  {buttonLabel}
                </LocalizedClientLink>
              ) : null}
              <LocalizedClientLink
                href="/contact"
                className="contrast-btn-outline inline-flex min-h-11 items-center"
              >
                {t("home.contact")}
              </LocalizedClientLink>
            </div>
          </div>
          {home.hero_image ? (
            <img
              src={home.hero_image}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="max-h-[28rem] w-full rounded-2xl object-cover"
            />
          ) : null}
        </div>

        <div className="mt-8 max-w-3xl">
          <HomeSearch embedded />
        </div>
      </div>
    </section>
  )
}

export default Hero
