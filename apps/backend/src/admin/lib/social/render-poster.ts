import type { TemplateImages } from "../../../modules/social-media/types"
import { FONTS, storeImages } from "./assets"
import { imagesIn } from "./fill-template"
import { fitCanvas } from "./fit-canvas"
import { hasOwnLayout, sizeOf, type SizeId } from "./sizes"

export type Poster = {
  /** Filled-in HTML with one root element. */
  html: string
  css: string
  /** Pictures set in the template editor. */
  images?: TemplateImages
}

const cache = new Map<string, Promise<string>>()

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("Could not read a picture"))
    reader.readAsDataURL(blob)
  })
}

/** A bundled asset as a data URL, fetched once per page load. */
function assetDataUrl(src: string): Promise<string> {
  if (src.startsWith("data:")) {
    return Promise.resolve(src)
  }
  let pending = cache.get(src)
  if (!pending) {
    pending = fetch(src)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load the design files. Refresh and try again.")
        }
        return response.blob()
      })
      .then(blobToDataUrl)
    pending.catch(() => cache.delete(src))
    cache.set(src, pending)
  }
  return pending
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("Could not load a picture"))
    image.src = src
  })
}

/** Puts the pictures into the code. Those in an `<img>` are marked with their name. */
async function insertImages(code: string, images: TemplateImages): Promise<string> {
  const own = storeImages()
  const urls = new Map<string, string>()
  await Promise.all(
    imagesIn(code).map(async (name) => {
      const src = images[name]?.src || own[name]
      if (!src) {
        throw new Error(`There is no picture called "${name}"`)
      }
      urls.set(name, await pictureDataUrl(src))
    })
  )
  return code
    .replace(/(<img\b)([^>]*?\bsrc=["']?\{\{\s*image\.([\w-]+)\s*\}\})/gi, '$1 data-image="$3"$2')
    .replace(/\{\{\s*image\.([\w-]+)\s*\}\}/g, (_, name) => urls.get(name) ?? "")
}

/**
 * Resizes pictures in the design, and adds the ones its code doesn't place. A
 * replacement keeps the room of the original, so another shape of logo never
 * covers the text around it.
 */
async function applyImageSettings(root: HTMLElement, images: TemplateImages, placed: string[]) {
  const page = root.ownerDocument
  const own = storeImages()
  for (const [name, { src, size, x = 60, y = 60, width = 240 }] of Object.entries(images)) {
    if (placed.includes(name)) {
      const original = src && own[name] ? await loadImage(await pictureDataUrl(own[name])) : null
      for (const image of root.querySelectorAll<HTMLElement>(`img[data-image="${name}"]`)) {
        if (original) {
          image.style.aspectRatio = `${original.naturalWidth} / ${original.naturalHeight}`
          if (page.defaultView!.getComputedStyle(image).objectFit === "fill") {
            image.style.objectFit = "contain"
          }
        }
        if (size && size !== 100) {
          image.style.setProperty("zoom", String(size / 100))
        }
      }
    } else if (src) {
      if (page.defaultView!.getComputedStyle(root).position === "static") {
        root.style.position = "relative"
      }
      const image = page.createElement("img")
      image.src = src
      image.style.cssText = `position:absolute;inset-inline-start:${x}px;top:${y}px;width:${width}px;height:auto;max-width:none;z-index:10`
      root.appendChild(image)
    }
  }
}

/** Uploaded pictures sit on this server, which may have another name in the saved link. */
export async function pictureDataUrl(src: string): Promise<string> {
  if (src.startsWith("data:")) {
    return src
  }
  const url = new URL(src, window.location.href)
  const own = `${window.location.origin}${url.pathname}`
  const places =
    url.pathname.startsWith("/static/") && url.origin !== window.location.origin
      ? [own, url.href]
      : [url.href]
  for (const place of places) {
    try {
      const response = await fetch(place)
      const blob = await response.blob()
      if (response.ok && blob.type.startsWith("image/")) {
        return await blobToDataUrl(blob)
      }
    } catch {
      // Try the next place.
    }
  }
  throw new Error("Could not load a picture. Upload it again and use the new link.")
}

async function fontCss(used: string): Promise<string> {
  const faces = Object.entries(FONTS)
    .filter(([name]) => used.includes(name))
    .flatMap(([name, files]) => files.map((file) => ({ name, ...file })))
  const rules = await Promise.all(
    faces.map(
      async ({ name, src, style, extra }) =>
        `@font-face{font-family:"${name}";src:url(${await assetDataUrl(src)});font-weight:200 900;font-style:${style ?? "normal"};${extra ?? ""}}`
    )
  )
  return rules.join("")
}

const fontSize = (element: Element) =>
  parseFloat(element.ownerDocument.defaultView!.getComputedStyle(element).fontSize)

function textSize(element: HTMLElement) {
  const range = element.ownerDocument.createRange()
  range.selectNodeContents(element)
  const { width, height } = range.getBoundingClientRect()
  return { width, height }
}

/**
 * `data-fit`: the design was drawn for the text in `data-sample`. When the real
 * text is longer, the font shrinks until it takes the same room, or up to
 * `data-room` times as much where the design has space to spare.
 */
function fitToSample(root: HTMLElement) {
  for (const element of root.querySelectorAll<HTMLElement>("[data-fit]")) {
    const samples = [
      ...(element.dataset.sample ? [element] : []),
      ...element.querySelectorAll<HTMLElement>("[data-sample]"),
    ]
    if (!samples.length) {
      continue
    }
    const oneLine = !element.querySelector("br")
    if (oneLine) {
      element.style.whiteSpace = "nowrap"
    }
    const real = samples.map((sample) => sample.innerHTML)
    samples.forEach((sample) => (sample.textContent = sample.dataset.sample ?? ""))
    const room = textSize(element)
    const line = element.offsetHeight
    samples.forEach((sample, i) => (sample.innerHTML = real[i]))
    const more = Number(element.dataset.room) || 1.06
    const start = fontSize(element)
    let size = start
    for (let now = textSize(element); now.width > room.width * more || now.height > room.height * 1.02; ) {
      size -= Math.max(1, size * 0.02)
      if (size < 14) {
        break
      }
      element.style.fontSize = `${size}px`
      now = textSize(element)
    }
    // Keep the height, so nothing below moves up.
    if (size < start) {
      if (oneLine) {
        const box = element.ownerDocument.defaultView!.getComputedStyle(element)
        const extra = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"] as const
        const inner = extra.reduce((sum, side) => sum - parseFloat(box[side]), line)
        element.style.lineHeight = `${inner}px`
      } else {
        element.style.minHeight = `${line}px`
      }
    }
  }
}

/**
 * `data-shrink="44"`: the font shrinks, down to that size, until the element
 * and its neighbours fit inside the parent. The first one, which is the name,
 * gives way before the others, so the price stays easy to read.
 */
function shrinkToParent(root: HTMLElement) {
  const view = root.ownerDocument.defaultView!
  const groups = new Map<HTMLElement, HTMLElement[]>()
  for (const element of root.querySelectorAll<HTMLElement>("[data-shrink]")) {
    const parent = element.parentElement!
    groups.set(parent, [...(groups.get(parent) ?? []), element])
  }
  for (const [parent, elements] of groups) {
    const style = view.getComputedStyle(parent)
    const pad = (...sides: string[]) =>
      sides.reduce((sum, side) => sum + parseFloat(style.getPropertyValue(side)), 0)
    const width = parent.clientWidth - pad("padding-left", "padding-right")
    const height = parent.clientHeight - pad("padding-top", "padding-bottom")
    const stacked = !style.display.includes("flex") || style.flexDirection.startsWith("column")
    const gap = parseFloat(style.rowGap) || 0
    const tooWide = (element: HTMLElement) =>
      Math.max(element.scrollWidth, element.offsetWidth) > width + 1
    const tooTall = () => {
      const rows = stacked ? ([...parent.children] as HTMLElement[]) : elements
      const heights = rows.map((row) => row.offsetHeight)
      const used = stacked
        ? heights.reduce((sum, row) => sum + row, gap * (rows.length - 1))
        : Math.max(...heights)
      return used > height + 1
    }
    const shrink = (element: HTMLElement, tooBig: (element: HTMLElement) => boolean, share = 1) => {
      const least = (Number(element.dataset.shrink) || 30) * share
      for (let size = fontSize(element); size > least && tooBig(element); ) {
        size = Math.max(least, size - 2)
        element.style.fontSize = `${size}px`
      }
    }
    elements.forEach((element) => shrink(element, tooWide))
    for (const element of elements.filter(tooWide)) {
      element.style.whiteSpace = "normal"
    }
    elements.forEach((element) => shrink(element, tooTall))
    // A little smaller still is better than no image.
    elements.forEach((element) => shrink(element, () => tooWide(element) || tooTall(), 0.8))
    if (tooTall() || elements.some(tooWide)) {
      throw new Error("the words are too long for this design, so shorten the name")
    }
  }
}

/**
 * Turns a poster into a PNG. It is laid out in a hidden frame, away from the
 * admin's own styles, then drawn to a canvas through an SVG that holds the
 * finished page with its fonts and pictures inside it. A size the styles don't
 * mention shows the post with more space around it.
 */
export async function renderPoster(poster: Poster, sizeId: SizeId = "post"): Promise<Blob> {
  const size = sizeOf(sizeId)
  const own = hasOwnLayout(poster.css, sizeId)
  const { width, height } = own ? size : sizeOf("post")
  const images = poster.images ?? {}
  const [html, posterCss, fonts] = await Promise.all([
    insertImages(poster.html, images),
    insertImages(poster.css, images),
    fontCss(poster.css + poster.html),
  ])
  // Logos come in any shape: none may grow taller than the designs allow.
  const logos =
    'img[data-image^="lockup"]{height:auto;max-height:150px;object-fit:contain;object-position:0 50%}' +
    'img[data-image^="mark"]{height:auto;max-height:226px;object-fit:contain}'
  const css = `*{margin:0;padding:0;box-sizing:border-box}${fonts}${logos}${posterCss}`

  const frame = document.createElement("iframe")
  frame.setAttribute("aria-hidden", "true")
  frame.tabIndex = -1
  // Templates are HTML that staff type in: nothing in them may run.
  frame.setAttribute("sandbox", "allow-same-origin")
  frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:${height}px;border:0;visibility:hidden`
  document.body.appendChild(frame)

  try {
    const page = frame.contentDocument
    if (!page) {
      throw new Error("Could not prepare the image")
    }
    page.open()
    page.write("<!DOCTYPE html><html><head><meta charset=utf-8></head><body></body></html>")
    page.close()
    const style = page.createElement("style")
    style.textContent = css
    page.head.appendChild(style)
    page.body.innerHTML = html
    page.querySelectorAll("script,iframe,object,embed,link").forEach((node) => node.remove())
    const root = page.body.firstElementChild as HTMLElement | null
    if (!root) {
      throw new Error("The template is empty")
    }
    root.dataset.size = own ? sizeId : "post"
    await applyImageSettings(root, images, imagesIn(poster.html + poster.css))
    await Promise.all(
      [...page.images].map(async (image) => {
        const src = image.getAttribute("src") ?? ""
        if (!src) {
          image.remove()
        } else if (!src.startsWith("data:")) {
          image.src = await pictureDataUrl(src)
        }
      })
    )

    const faces: Promise<unknown>[] = []
    page.fonts.forEach((face) => faces.push(face.load()))
    await Promise.all([
      ...faces,
      ...[...page.images].map((image) => image.decode()),
    ])

    fitToSample(root)
    shrinkToParent(root)

    const xml = new XMLSerializer()
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">` +
      `${xml.serializeToString(style)}${xml.serializeToString(root)}</div></foreignObject></svg>`
    const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      throw new Error("Canvas is not available")
    }
    // Safari can draw the first pass before the embedded fonts are ready.
    ctx.drawImage(image, 0, 0)
    await new Promise((resolve) => setTimeout(resolve, 60))
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(image, 0, 0)

    const blob = await new Promise<Blob | null>((resolve) =>
      (own ? canvas : fitCanvas(canvas, size)).toBlob(resolve, "image/png")
    )
    if (!blob) {
      throw new Error("Could not create the image")
    }
    return blob
  } finally {
    frame.remove()
  }
}
