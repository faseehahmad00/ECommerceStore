import type { SiteLocale } from "@lib/router/locale"
import { localized, storeSettings } from "@lib/store-config"

export type FaqItem = { question: string; answer: string }

/** Questions and answers from Admin -> Store Front Assets, in the page's language. */
export const storeFaqs = (locale: SiteLocale): FaqItem[] =>
  storeSettings().pages.faqs.map((faq) => ({
    question: localized(faq.question, faq.question_ur, locale),
    answer: localized(faq.answer, faq.answer_ur, locale),
  }))

/** FAQPage structured data, or null when there are no questions. */
export function buildFaqJsonLd(faqs: FaqItem[]) {
  if (!faqs.length) return null
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  }
}
