/** "multi" shows several products in one image. */
export type SocialTemplateType = "product" | "multi" | "promo"

export type BuiltinTemplate = {
  /** Never change a key: it links the saved template to its original. */
  key: string
  name: string
  type: SocialTemplateType
  css: string
  html_en: string
  html_ur: string
}
