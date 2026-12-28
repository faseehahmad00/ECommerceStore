import type { SocialProduct, SocialTemplate } from "./api"
import { fillCaption, fillTemplate, type Language, type TemplateValues } from "./fill-template"
import { prepareProductPhoto } from "./product-photo"
import { postPack, postTitle, type ProductPost } from "./product-text"
import { pictureDataUrl, renderPoster } from "./render-poster"
import type { SizeId } from "./sizes"
import { storeValues } from "./store-values"

export type Site = "instagram" | "facebook"

export const SITES: { id: Site; label: string }[] = [
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
]

export const LANGUAGES: { id: Language; label: string }[] = [
  { id: "en", label: "English" },
  { id: "ur", label: "Urdu" },
]

export const makeImage = (
  template: Pick<SocialTemplate, "html_en" | "html_ur" | "css" | "images">,
  values: TemplateValues,
  language: Language,
  size: SizeId = "post"
) =>
  renderPoster(
    {
      css: template.css,
      images: template.images ?? {},
      html: fillTemplate(language === "ur" ? template.html_ur : template.html_en, { ...storeValues(language), ...values }, language),
    },
    size
  )

/** The text to post with an image. Facebook's version has no link in it. */
export const makeCaption = (
  template: Pick<SocialTemplate, "caption_en" | "caption_ur">,
  values: TemplateValues,
  language: Language,
  site: Site
) =>
  fillCaption(language === "ur" ? template.caption_ur : template.caption_en, {
    ...storeValues(language),
    ...values,
    facebook: site === "facebook",
  }).trim()

/**
 * The words on a product's post: the saved ones, or else the store's. `sizeId`
 * limits it to one size; otherwise every size is listed with the lowest price.
 */
export function productPost(
  product: SocialProduct,
  language: Language,
  sizeId?: string | null
): ProductPost {
  const sizes = sizeId ? product.sizes.filter((size) => size.id === sizeId) : product.sizes
  const prices = sizes.map((size) => size.price).filter((price): price is number => price !== null)
  const lowest = prices.length ? Math.min(...prices) : 0
  const saved = product.words?.[language]
  const pack = postPack(
    sizes.map((size) => size.title),
    language
  )
  return {
    title:
      saved?.title ??
      postTitle((language === "ur" ? product.title_ur : product.title) ?? "", product.brand),
    brand: saved?.brand ?? product.brand ?? "",
    pack: sizeId ? pack : saved?.pack ?? pack,
    price: lowest,
    priceFrom: prices.some((price) => price !== lowest),
  }
}

/** Why a post can't be made, or null when it can. */
export function postProblem(post: ProductPost, language: Language): string | null {
  if (!post.title.trim()) {
    return language === "ur" ? "no reviewed Urdu name" : "no name"
  }
  return post.price > 0 ? null : "no price"
}

export async function productPhoto(product: SocialProduct) {
  if (!product.photo) {
    throw new Error("no photo")
  }
  return prepareProductPhoto(await pictureDataUrl(product.photo))
}

/** The brand when they share one, or a line that fits any mix. */
export function defaultHeading(products: SocialProduct[], language: Language): string {
  const brands = new Set(products.map((product) => productPost(product, language).brand))
  const [brand] = brands
  if (brands.size === 1 && brand) {
    return language === "ur" ? `${brand} کی مصنوعات` : `${brand} products`
  }
  return language === "ur" ? "آن لائن دستیاب" : "Available online"
}
