import { isBankTransferPromoCode } from "./bank-transfer"
import { parseMaxDiscountAmount } from "./promotion-max-cap"
import { storeCountry, storeCurrency, storeLocale, storeTimezone } from "./store-profile"

type Rule = {
  attribute?: string | null
  operator?: string | null
  values?: ({ value?: string | null } | null)[] | null
} | null

export type PromotionForPost = {
  code?: string | null
  is_automatic?: boolean | null
  type?: string | null
  status?: string | null
  limit?: number | null
  used?: number | null
  metadata?: Record<string, unknown> | null
  rules?: Rule[] | null
  application_method?: {
    type?: string | null
    value?: number | null
    target_type?: string | null
    allocation?: string | null
    max_quantity?: number | null
    apply_to_quantity?: number | null
    buy_rules_min_quantity?: number | null
    target_rules?: Rule[] | null
    buy_rules?: Rule[] | null
  } | null
  campaign?: {
    starts_at?: string | Date | null
    ends_at?: string | Date | null
    budget?: {
      type?: string | null
      limit?: number | null
      used?: number | null
      attribute?: string | null
    } | null
  } | null
}

/** Names for the ids in rules: `names.get(id)`. */
export type RuleNames = Map<string, { en: string; ur: string }>

export type PromotionPost = {
  code: string
  /** Shown in place of the code when customers don't type one. */
  no_code: string | null
  offer: string
  /** Last day in the store's time zone, YYYY-MM-DD. */
  end_date: string | null
  conditions: { en: string[]; ur: string[] }
  /** Reasons to think twice before posting it. */
  warnings: string[]
}

const MONTHS_UR = ["جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"]

/**
 * The calendar day in the store's time zone. A midnight end belongs to the day before: an
 * offer that ends at 1 February 00:00 can last be used on 31 January.
 */
export function storeDay(value: string | Date, isEnd = false): string {
  const time = new Date(value).getTime() - (isEnd ? 1 : 0)
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: storeTimezone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(time))
}

const amount = (value: unknown) => Number(value).toLocaleString("en-US")

const countryName = (code: string) => {
  try {
    return new Intl.DisplayNames("en", { type: "region" }).of(code.toUpperCase())
  } catch {
    return undefined
  }
}

const money = (value: unknown) =>
  new Intl.NumberFormat(storeLocale(), {
    style: "currency",
    currency: storeCurrency().toUpperCase(),
    ...(Number.isInteger(Number(value)) ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}),
  }).format(Number(value))

export function describePromotion(
  promotion: PromotionForPost,
  names: RuleNames = new Map(),
  now = new Date()
): PromotionPost {
  const method = promotion.application_method ?? {}
  const budget = promotion.campaign?.budget
  const en: string[] = []
  const ur: string[] = []
  const warnings: string[] = []
  const add = (english: string, urdu: string) => {
    en.push(english)
    ur.push(urdu)
  }

  const value = Number(method.value ?? 0)
  const isPercentage = method.type === "percentage"
  const offer = isPercentage ? `${amount(value)}%` : money(value)

  // How often it can be used comes first: it is what customers get wrong most.
  if (promotion.limit === 1) {
    add("One-time use only", "صرف ایک بار قابل استعمال")
  } else if (promotion.limit) {
    add(`First ${amount(promotion.limit)} orders only`, `صرف پہلے ${amount(promotion.limit)} آرڈرز کے لیے`)
  }
  if (budget?.limit) {
    const limit = Number(budget.limit)
    if (budget.type === "use_by_attribute") {
      add(
        limit === 1 ? "One use per customer" : `${amount(limit)} uses per customer`,
        limit === 1 ? "ہر گاہک کے لیے ایک بار" : `ہر گاہک کے لیے ${amount(limit)} بار`
      )
    } else if (budget.type === "usage") {
      if (limit !== promotion.limit) {
        add(`First ${amount(limit)} orders only`, `صرف پہلے ${amount(limit)} آرڈرز کے لیے`)
      }
    } else {
      add("While the offer lasts", "محدود مدت کی پیشکش")
    }
  }

  const values = (rule: Rule) =>
    (rule?.values ?? []).map((item) => item?.value ?? "").filter(Boolean)

  for (const rule of promotion.rules ?? []) {
    const attribute = rule?.attribute ?? ""
    if (/(^|\.)(subtotal|item_subtotal|item_total|total)$/.test(attribute)) {
      const least = Number(values(rule)[0])
      if (Number.isFinite(least) && (rule?.operator === "gte" || rule?.operator === "gt")) {
        add(`Minimum order ${money(least)}`, `کم از کم آرڈر ${money(least)}`)
        continue
      }
    }
    if (attribute === "currency_code") {
      continue
    }
    const labels = values(rule).map((id) => names.get(id))
    if (!labels.length || labels.some((label) => !label)) {
      warnings.push("One of its conditions could not be read, so it is not on the image.")
      continue
    }
    // The store's own country goes without saying.
    const home = countryName(storeCountry())
    if (labels.every((label) => label!.en === home) && rule?.operator !== "ne") {
      continue
    }
    const listEn = labels.map((label) => label!.en).join(", ")
    const listUr = labels.map((label) => label!.ur).join("، ")
    const not = rule?.operator === "ne"
    if (attribute.includes("groups")) {
      add(not ? `Not for ${listEn} customers` : `For ${listEn} customers only`, not ? `${listUr} گاہکوں کے لیے نہیں` : `صرف ${listUr} گاہکوں کے لیے`)
    } else {
      add(not ? `Not in ${listEn}` : `Only in ${listEn}`, not ? `${listUr} میں نہیں` : `صرف ${listUr} میں`)
    }
  }

  const listed = (rules: Rule[] | null | undefined, not: boolean) => {
    const ids = (rules ?? [])
      .filter((rule) => (rule?.operator === "ne") === not && rule?.attribute !== "currency_code")
      .flatMap(values)
    if (!ids.length) {
      return null
    }
    const labels = ids.map((id) => names.get(id))
    if (ids.length > 3 || labels.some((label) => !label)) {
      return { en: "selected products", ur: "منتخب مصنوعات" }
    }
    return {
      en: labels.map((label) => label!.en).join(", "),
      ur: labels.map((label) => label!.ur).join("، "),
    }
  }

  const only = listed(method.target_rules, false)
  const except = listed(method.target_rules, true)
  if (promotion.type === "buyget") {
    const from = listed(method.buy_rules, false) ?? { en: "any products", ur: "کوئی بھی مصنوعات" }
    const buy = method.buy_rules_min_quantity ?? 1
    const get = method.apply_to_quantity ?? 1
    add(
      `Buy ${buy} of ${from.en}, discount on ${get}${only ? ` of ${only.en}` : ""}`,
      `${from.ur} میں سے ${buy} خریدیں، ${only ? `${only.ur} میں سے ` : ""}${get} پر رعایت`
    )
  } else if (method.target_type === "shipping_methods") {
    add("Off delivery charges only", "صرف ڈیلیوری چارجز پر رعایت")
  } else if (only) {
    add(`On ${only.en} only`, `صرف ${only.ur} پر`)
  }
  if (except) {
    add(`Not on ${except.en}`, `${except.ur} پر نہیں`)
  }
  if (method.allocation === "once" && method.max_quantity) {
    add(`On ${method.max_quantity} item${method.max_quantity > 1 ? "s" : ""} per order`, `فی آرڈر ${method.max_quantity} عدد پر`)
  } else if (method.allocation === "each" && method.max_quantity) {
    add(`Up to ${method.max_quantity} of each item`, `ہر چیز کے ${method.max_quantity} عدد تک`)
  }

  const cap = isPercentage ? parseMaxDiscountAmount(promotion.metadata) : null
  if (cap) {
    add(`Max discount ${money(cap)}`, `زیادہ سے زیادہ رعایت ${money(cap)}`)
  }
  if (isBankTransferPromoCode(promotion.code)) {
    add("Only when you pay by bank transfer", "صرف بینک ٹرانسفر سے ادائیگی پر")
    warnings.push(
      "Checkout applies this discount by itself on bank transfer payments, so the image doesn't ask for a code."
    )
  } else if (promotion.is_automatic) {
    warnings.push("This discount applies by itself, so the image doesn't ask for a code.")
  }

  const no_code = isBankTransferPromoCode(promotion.code)
    ? "BANK TRANSFER"
    : promotion.is_automatic
      ? "NO CODE NEEDED"
      : null

  const { starts_at, ends_at } = promotion.campaign ?? {}
  if (starts_at && new Date(starts_at) > now) {
    const [year, month, day] = storeDay(starts_at).split("-").map(Number)
    const english = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    })
    add(`Starts ${english}`, `${day} ${MONTHS_UR[month - 1]} سے شروع`)
    warnings.push(`This discount doesn't work until ${english}.`)
  }
  if (ends_at && new Date(ends_at) <= now) {
    warnings.push("This discount has ended.")
  }
  if (!ends_at) {
    warnings.push("This discount has no end date, so the image doesn't show one. Add one through its campaign.")
  }
  if (promotion.status && promotion.status !== "active") {
    warnings.push(`This discount is ${promotion.status}, so the code doesn't work yet.`)
  }
  const usedUp =
    (promotion.limit && Number(promotion.used ?? 0) >= promotion.limit) ||
    (budget?.limit &&
      budget.type !== "use_by_attribute" &&
      Number(budget.used ?? 0) >= Number(budget.limit))
  if (usedUp) {
    warnings.push("This discount has been used up.")
  }

  return {
    code: (promotion.code ?? "").trim().toUpperCase(),
    no_code,
    offer,
    end_date: ends_at ? storeDay(ends_at, true) : null,
    conditions: { en, ur },
    warnings,
  }
}
