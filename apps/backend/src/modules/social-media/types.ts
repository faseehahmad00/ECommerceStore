import type { SocialTemplateType } from "./builtin/types"

export type SocialWords = { title: string; brand: string; pack: string }

/** Corrected words per language. A language that is missing uses the store's own. */
export type SocialProductWords = { en?: SocialWords; ur?: SocialWords }

/**
 * A picture set in the template editor. When the template's code has
 * `{{image.name}}`, the picture goes there and `size` scales it. Otherwise it
 * is placed on top of the design at `x`, `y` and `width`, in pixels.
 */
export type TemplateImage = {
  /** Left out: the picture that came with the design. */
  src?: string
  /** Percent of the size the design gives it. */
  size?: number
  /** From the left, or from the right in Urdu, whose designs are mirrored. */
  x?: number
  y?: number
  width?: number
}

export type TemplateImages = Record<string, TemplateImage>

/** What a person edits in a template, and what its history keeps. */
export type TemplateContent = {
  name: string
  type: SocialTemplateType
  html_en: string
  html_ur: string
  css: string
  caption_en: string
  caption_ur: string
  images: TemplateImages | null
}
