export type StoreSearchHit = {
  objectID: string
  title: string | null
  handle: string | null
  thumbnail: string | null
  brand?: string | null
  /** Reviewed Urdu title; null until a person has checked the translation. */
  title_ur?: string | null
  brand_ur?: string | null
} & Record<string, unknown>
