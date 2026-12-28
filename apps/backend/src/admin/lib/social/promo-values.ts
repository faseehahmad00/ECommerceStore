import type { Language, TemplateValues } from "./fill-template"

export type PromoFacts = {
  code: string
  /** Shown in place of the code when customers don't type one. */
  no_code?: string | null
  /** "5%" or "$10" */
  offer: string
  /** Last day of the offer in the store's time zone, YYYY-MM-DD, or null when it has no end. */
  end_date: string | null
  conditions: { en: string[]; ur: string[] }
}

/** A template that names the last day only works for a discount that has one. */
const needsEndDate = (html: string) => html.includes("calendar_days")

/** Why a template can't show this discount, or null when it can. */
export function promoProblem(
  { html_en, html_ur }: { html_en: string; html_ur: string },
  facts: Pick<PromoFacts, "end_date" | "no_code">
): string | null {
  if (!facts.end_date && needsEndDate(html_en + html_ur)) {
    return "Needs an end date"
  }
  return facts.no_code && ![html_en, html_ur].every((html) => html.includes("no_code"))
    ? "Needs a code"
    : null
}

const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ur: ["جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"],
}

function ordinal(day: number) {
  const suffix = day % 100 > 10 && day % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][day % 10] ?? "th"
  return `${day}${suffix}`
}

export function promoValues(facts: PromoFacts, language: Language): TemplateValues {
  const values: TemplateValues = {
    code: facts.no_code || facts.code,
    no_code: Boolean(facts.no_code),
    bank_transfer: facts.no_code === "BANK TRANSFER",
    // Kept on one line, whatever the design.
    offer: facts.offer.replace(/ /g, "\u00a0"),
    // For captions: "5%", or in Urdu "5 فیصد".
    offer_text:
      language === "ur"
        ? facts.offer.replace(/^(.+)%$/, "$1 فیصد")
        : facts.offer,
    terms: facts.conditions[language].join(" • "),
    valid_line: language === "ur" ? "آج ہی آن لائن آرڈر کریں" : "Order online today",
    valid_line_short: language === "ur" ? "آج ہی آن لائن آرڈر کریں" : "Order online today",
  }
  if (!facts.end_date) {
    return values
  }
  const [year, month, day] = facts.end_date.split("-").map(Number)
  const name = MONTHS[language][month - 1]
  const short = language === "ur" ? name : name.slice(0, 3)
  const line = (date: string) => (language === "ur" ? `آفر ${date} تک` : `Valid till ${date}`)

  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  // The calendar's weeks start on Monday.
  const blanks = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7
  const cells = [
    ...Array.from({ length: blanks }, () => "<i></i>"),
    ...Array.from({ length: days }, (_, i) =>
      i + 1 === day ? `<i class="x">${i + 1}</i>` : `<i>${i + 1}</i>`
    ),
  ]
  return {
    ...values,
    valid_line: line(`${day} ${name} ${year}`),
    valid_line_short: line(`${day} ${short} ${year}`),
    end_date: `${day} ${name} ${year}`,
    end_date_short: `${day} ${short} ${year}`,
    end_day: String(day),
    end_day_ordinal: language === "ur" ? String(day) : ordinal(day),
    end_month: name,
    end_year: String(year),
    calendar_days: cells.join(""),
    calendar_row_height: blanks + days > 35 ? "66" : "77",
  }
}
