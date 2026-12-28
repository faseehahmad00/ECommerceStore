import { listProducts, type SocialTemplate } from "./api"
import { LONG_PRODUCT, SAMPLE_PROMOS } from "./fields"
import type { Language } from "./fill-template"
import { makeCaption, makeImage, postProblem, productPhoto, productPost, type Site } from "./make-image"
import { multiValues, productValues, type ProductPost } from "./product-text"
import { promoProblem, promoValues } from "./promo-values"
import type { SizeId } from "./sizes"

type Item = {
  photo: Awaited<ReturnType<typeof productPhoto>>
  words: Record<Language, ProductPost>
}

const FALLBACK: Record<Language, ProductPost> = {
  en: { title: "Classic T-Shirt", brand: "Sample Brand", pack: "S / M / L", price: 20, priceFrom: false },
  ur: { title: "کلاسک ٹی شرٹ", brand: "نمونہ برانڈ", pack: "S / M / L", price: 20, priceFrom: false },
}

const MOST = 6

let sample: Promise<Item[]> | null = null

/** Real products from the store, so a template is judged on real content. */
async function loadSample(): Promise<Item[]> {
  const { products } = await listProducts({ limit: "20" })
  const items: Item[] = []
  for (const product of products) {
    try {
      const photo = await productPhoto(product)
      const words = { en: productPost(product, "en"), ur: productPost(product, "ur") }
      items.push({
        photo,
        words: {
          en: postProblem(words.en, "en") ? FALLBACK.en : words.en,
          ur: postProblem(words.ur, "ur") ? FALLBACK.ur : words.ur,
        },
      })
    } catch {
      // No usable photo on this one; try the next.
    }
    if (items.length === MOST) {
      break
    }
  }
  return items.length ? items : [{ photo: { src: "", className: "" }, words: FALLBACK }]
}

export const SAMPLES = {
  product: [
    { id: "simple", label: "A product from the store" },
    { id: "long", label: "Long name and price" },
  ],
  multi: [
    { id: "simple", label: "4 products" },
    { id: "2", label: "2 products" },
    { id: "3", label: "3 products" },
    { id: "6", label: "6 products" },
  ],
  promo: SAMPLE_PROMOS.map(({ id, label }) => ({ id, label })),
}

type Design = Pick<
  SocialTemplate,
  "type" | "html_en" | "html_ur" | "css" | "images" | "caption_en" | "caption_ur"
>

async function sampleValues(type: Design["type"], language: Language, sampleId: string) {
  if (type === "promo") {
    const promo = SAMPLE_PROMOS.find(({ id }) => id === sampleId) ?? SAMPLE_PROMOS[0]
    return promoValues(promo.facts, language)
  }
  sample ??= loadSample().catch((error) => {
    sample = null
    throw error
  })
  const items = await sample
  if (type === "multi") {
    const count = Number(sampleId) || 4
    const shown = Array.from({ length: count }, (_, i) => items[i % items.length])
    return multiValues(
      language === "ur" ? "آن لائن دستیاب" : "Available online",
      shown.map(({ photo, words }) => ({ photo, post: words[language] })),
      language
    )
  }
  const post = sampleId === "long" ? LONG_PRODUCT[language] : items[0].words[language]
  return productValues(post, items[0].photo, language)
}

/** A template filled with sample content, for the list and the editor. */
export const samplePicture = async (
  template: Design,
  language: Language,
  sampleId = "simple",
  size: SizeId = "post"
): Promise<Blob> => {
  const promo = template.type === "promo" && SAMPLE_PROMOS.find(({ id }) => id === sampleId)
  if (promo && promo.facts.no_code && promoProblem(template, promo.facts)) {
    throw new Error("This template always asks for a code. Add the no_code field to use it without one.")
  }
  return makeImage(template, await sampleValues(template.type, language, sampleId), language, size)
}

export const sampleCaption = async (
  template: Design,
  language: Language,
  sampleId: string,
  site: Site
): Promise<string> =>
  makeCaption(template, await sampleValues(template.type, language, sampleId), language, site)
