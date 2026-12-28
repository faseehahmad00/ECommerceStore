import { useT } from "@lib/i18n"
import { storePhone, storeSettings, telHref, whatsappHref } from "@lib/store-config"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/** Closing block of the home page. Hidden until it has a title in the admin. */
export default function StoreBand() {
  const t = useT()
  const { band_title, band_text } = storeSettings().home
  const phone = storePhone()
  const whatsapp = whatsappHref()

  if (!band_title) {
    return null
  }

  return (
    <section className="content-container pb-12 sm:pb-16" aria-labelledby="home-band">
      <div className="rounded-2xl border border-grey-20 bg-brand-50 p-5 sm:p-10">
        <h2 id="home-band" className="text-2xl font-semibold text-grey-90" dir="auto">
          {band_title}
        </h2>
        {band_text ? (
          <p className="mt-4 max-w-2xl whitespace-pre-line text-sm leading-6 text-grey-60" dir="auto">
            {band_text}
          </p>
        ) : null}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
          <LocalizedClientLink
            href="/contact"
            className="contrast-btn inline-flex min-h-11 items-center justify-center"
          >
            {t("home.contact")}
          </LocalizedClientLink>
          {phone ? (
            <a
              href={telHref(phone)}
              className="contrast-btn-outline inline-flex min-h-11 items-center justify-center"
            >
              <span className="sr-only">{t("home.call")}: </span>
              <span dir="ltr">{phone}</span>
            </a>
          ) : null}
          {whatsapp ? (
            <a
              href={whatsapp}
              className="contrast-btn-outline inline-flex min-h-11 items-center justify-center"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("contact.whatsapp")}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  )
}
