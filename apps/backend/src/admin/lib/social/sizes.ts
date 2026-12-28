export type SizeId = "post" | "square" | "story"

export type Size = { id: SizeId; label: string; about: string; width: number; height: number }

/** Every size is made from the same template. The post is what designs are drawn for. */
export const SIZES: Size[] = [
  { id: "post", label: "Post", about: "1080 × 1350", width: 1080, height: 1350 },
  { id: "square", label: "Square", about: "1080 × 1080", width: 1080, height: 1080 },
  { id: "story", label: "Story and WhatsApp status", about: "1080 × 1920", width: 1080, height: 1920 },
]

export const sizeOf = (id: SizeId) => SIZES.find((size) => size.id === id)!

/** Whether a template's styles say how it looks at this size. */
export const hasOwnLayout = (css: string, id: SizeId) =>
  id === "post" || new RegExp(`\\[data-size=["']?${id}["']?\\]`).test(css)

/** File names keep their old form for a post: "name-en.png", "name-en-story.png". */
export const imageFile = (name: string, language: string, size: SizeId) =>
  `${name}-${language}${size === "post" ? "" : `-${size}`}.png`
