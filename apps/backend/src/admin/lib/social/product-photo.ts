import { loadImage } from "./render-poster"

export type ProductPhoto = {
  /** Data URL of the photo, trimmed to the pack. Goes in `{{photo}}`. */
  src: string
  /** "wide" and "scene" when they apply. Goes in `{{photo_class}}`. */
  className: string
}

/** Trims the white margin, so every pack fills the photo area. */
export async function prepareProductPhoto(src: string): Promise<ProductPhoto> {
  const image = await loadImage(src)
  const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) {
    throw new Error("Canvas is not available")
  }
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(image, 0, 0, width, height)

  const { data } = ctx.getImageData(0, 0, width, height)
  let left = width
  let right = -1
  let top = height
  let bottom = -1
  let whiteEdge = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (Math.min(data[i], data[i + 1], data[i + 2]) < 241) {
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      } else if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        whiteEdge++
      }
    }
  }
  if (right < 0) {
    throw new Error("The product photo is blank")
  }
  const w = right - left + 1
  const h = bottom - top + 1
  const cut = document.createElement("canvas")
  cut.width = w
  cut.height = h
  cut.getContext("2d")?.drawImage(canvas, left, top, w, h, 0, 0, w, h)
  // A photo with little white around its edge has its own background.
  const scene = whiteEdge < (width + height) * 0.5
  return {
    src: cut.toDataURL("image/jpeg", 0.94),
    className: [w / h > 1.25 ? "wide" : "", scene ? "scene" : ""].filter(Boolean).join(" "),
  }
}
