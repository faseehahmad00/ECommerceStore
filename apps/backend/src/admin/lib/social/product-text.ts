import { storeContext } from "../store-context"
import type { Language, TemplateValues } from "./fill-template"

const UNITS_UR: Record<string, string> = {
  ml: "ملی لیٹر",
  litre: "لیٹر",
  g: "گرام",
  kg: "کلوگرام",
  pcs: "عدد",
  pack: "پیک",
  small: "چھوٹا",
  medium: "درمیانہ",
  large: "بڑا",
}

const tidy = (text: string) => text.replace(/\s+/g, " ").trim()

/** X-20 stays on one line; two long words joined by a hyphen may break there. */
const keepHyphens = (text: string) => text.replace(/(?<![a-z]{5})-|-(?![A-Za-z]{5})/g, "‑")

/** Lets a long run such as 18/19/40/49 break over lines. */
const breakable = (text: string) =>
  /(\w+\/){3}/.test(text) ? text.replace(/\//g, "/​") : text

/** The product name without its brand in brackets, which has its own line. */
export function postTitle(title: string, brand?: string | null): string {
  return tidy(brand ? title.replace(`(${brand})`, "") : title)
}

/** "60 ml, 120 ml" becomes "60 / 120 ml"; many sizes become "30 to 450 ml". */
export function postPack(sizes: string[], language: Language): string {
  const list = [
    ...new Set(
      sizes.map((size) =>
        tidy(size.replace(/(\d)\s*(ml|gm|g|kg)\b/gi, "$1 $2").replace(/\bgm\b/gi, "g"))
      )
    ),
  ].filter((size) => size && !/^(default|one size)/i.test(size))
  const parts = list.map((size) => size.match(/^(\d+) (.+)$/))
  let text = list.length < 5 ? list.join(" / ") : `${list[0]} & more`
  if (list.length > 1 && parts.every((part) => part && part[2] === parts[0]![2])) {
    const amounts = parts.map((part) => Number(part![1])).sort((a, b) => a - b)
    const range =
      amounts.length < 4 ? amounts.join(" / ") : `${amounts[0]} to ${amounts[amounts.length - 1]}`
    text = `${range} ${parts[0]![2]}`
  }
  if (language === "en") {
    return text
  }
  return text
    .replace(" & more", " اور دیگر")
    .replace(/ to /g, " تا ")
    .replace(/(?<![A-Za-z\d])[A-Za-z]+/g, (word) => UNITS_UR[word.toLowerCase()] ?? word)
}

export type ProductPost = {
  title: string
  brand: string
  pack: string
  price: number
  /** Sizes differ in price, so the post says "From". */
  priceFrom: boolean
}

const decimals = (value: number) =>
  Number.isInteger(value) ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}

/** The price in the store's currency, as one value and in two parts. */
function priceValues(value: number) {
  const { currency, number_locale } = storeContext()
  const format = new Intl.NumberFormat(number_locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    ...decimals(value),
  })
  const parts = format.formatToParts(value)
  return {
    // Kept on one line, whatever the design.
    price: format.format(value).replace(/ /g, " "),
    currency: parts.find(({ type }) => type === "currency")?.value ?? currency.toUpperCase(),
    amount: parts
      .filter(({ type }) => type !== "currency" && type !== "literal")
      .map(({ value: part }) => part)
      .join(""),
  }
}

export function productValues(
  post: ProductPost,
  photo: { src: string; className: string },
  language: Language
): TemplateValues {
  return {
    title: breakable(language === "en" ? keepHyphens(post.title) : post.title),
    brand: post.brand,
    // No line starts with a slash.
    pack: post.pack.replace(/ \/ /g, " / "),
    ...priceValues(post.price),
    price_from: post.priceFrom,
    photo: photo.src,
    photo_class: photo.className,
  }
}

/** Several products in one image: the template repeats `{{#products}}` for each. */
export function multiValues(
  heading: string,
  items: { post: ProductPost; photo: { src: string; className: string } }[],
  language: Language
): TemplateValues {
  return {
    heading,
    many: items.length > 4,
    products: items.map(({ post, photo }) => productValues(post, photo, language)),
  }
}
