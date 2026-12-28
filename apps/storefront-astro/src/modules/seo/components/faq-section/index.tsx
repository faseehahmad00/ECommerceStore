import { useT } from "@lib/i18n"
import type { FaqItem } from "@lib/seo/faq"

type FaqSectionProps = {
  title?: string
  /** Already in the page's language (see storeFaqs). */
  faqs: FaqItem[]
}

/** Questions and answers as native disclosure widgets (no JavaScript). */
export default function FaqSection({ title, faqs }: FaqSectionProps) {
  const t = useT()

  if (!faqs.length) {
    return null
  }

  return (
    <section className="mt-10" data-testid="seo-faq-section" aria-labelledby="faq-title">
      <h2 id="faq-title" className="mb-4 text-xl font-semibold text-grey-90">
        {title ?? t("home.faq.title")}
      </h2>
      <div className="divide-y divide-grey-20 border-y border-grey-20">
        {faqs.map((faq) => (
          <details key={faq.question} className="group py-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 font-medium text-grey-90 [&::-webkit-details-marker]:hidden">
              <span>{faq.question}</span>
              <span
                aria-hidden
                className="shrink-0 text-xl leading-none text-brand-600 transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="whitespace-pre-line pb-4 text-sm leading-6 text-grey-60">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
