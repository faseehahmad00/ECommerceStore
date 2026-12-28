import { LOCALE_BCP47 } from "@lib/router/locale"
import type { ProductReviewSummary } from "@lib/data/reviews"
import { formatNumber, getTranslator } from "@lib/i18n"
import type { SiteLocale } from "@lib/router/locale"

import ReviewStars from "./review-stars"

type ProductReviewsProps = {
  summary: ProductReviewSummary
  locale: SiteLocale
  children?: React.ReactNode
}

/** Server-rendered list of approved reviews. The write form is a separate island. */
export default function ProductReviews({ summary, locale, children }: ProductReviewsProps) {
  const t = getTranslator(locale)
  const dateFormat = new Intl.DateTimeFormat(LOCALE_BCP47[locale], {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-grey-20 pb-4">
        <div>
          <h2 id="reviews-heading" className="text-2xl font-semibold text-grey-90">
            {t("reviews.title")}
          </h2>
          {summary.count > 0 && summary.average != null ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-grey-60">
              <ReviewStars
                rating={summary.average}
                size="md"
                label={t("reviews.average", { rating: summary.average.toFixed(1) })}
              />
              <span>
                {t("reviews.average", { rating: summary.average.toFixed(1) })}
                {" · "}
                {summary.count === 1
                  ? t("reviews.one")
                  : t("reviews.count", { count: formatNumber(summary.count) })}
              </span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-grey-60">{t("reviews.none")}</p>
          )}
        </div>
      </div>

      {summary.reviews.length > 0 ? (
        <ul className="divide-y divide-grey-20">
          {summary.reviews.map((review) => (
            <li key={review.id} className="py-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <ReviewStars
                  rating={review.rating}
                  label={t("reviews.stars", { count: String(review.rating) })}
                />
                {review.title ? (
                  <h3 className="font-semibold text-grey-90">{review.title}</h3>
                ) : null}
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-grey-70" lang="und">
                {review.content}
              </p>
              <p className="mt-2 text-xs text-grey-50">
                {review.author_name}
                {review.verified ? (
                  <span className="ms-2 rounded bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700">
                    {t("reviews.verified")}
                  </span>
                ) : null}
                <span className="ms-2">
                  <time dateTime={review.created_at}>
                    {dateFormat.format(new Date(review.created_at))}
                  </time>
                </span>
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      {children}
    </section>
  )
}
