import type { Size } from "./sizes"

/** Smallest step between neighbours that counts as a visible change. */
const STEP = 26
/** Width of the design's margin that is safe to repeat: nothing is written in it. */
const MARGIN = 24

/** Visible changes along one edge of the design. */
function changesAlong(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  const { data } = ctx.getImageData(x, y, width, height)
  let changes = 0
  for (let i = 16; i < data.length; i += 16) {
    if ([0, 1, 2].some((channel) => Math.abs(data[i + channel] - data[i - 16 + channel]) > STEP)) {
      changes++
    }
  }
  return changes
}

/**
 * Puts a finished post on a canvas of another shape, whole and centred. The
 * space around it continues the design: a plain edge is stretched outwards, and
 * a patterned one is repeated, mirrored each time so that it joins up.
 */
export function fitCanvas(post: HTMLCanvasElement, size: Size): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = size.width
  canvas.height = size.height
  const ctx = canvas.getContext("2d")
  const from = post.getContext("2d")
  if (!ctx || !from) {
    throw new Error("Canvas is not available")
  }
  ctx.imageSmoothingQuality = "high"
  const scale = Math.min(size.width / post.width, size.height / post.height)
  const width = Math.round(post.width * scale)
  const height = Math.round(post.height * scale)
  const x = Math.round((size.width - width) / 2)
  const y = Math.round((size.height - height) / 2)

  const edge = (upright: boolean, far: boolean) => {
    const space = upright ? y : x
    if (!space) {
      return
    }
    const length = upright ? post.height : post.width
    const changes = upright
      ? changesAlong(from, 0, far ? length - 1 : 0, post.width, 1)
      : changesAlong(from, far ? length - 1 : 0, 0, 1, post.height)
    // Bands of colour across the design carry on well to its sides.
    const depth = changes <= (upright ? 0 : 16) ? 1 : MARGIN
    const step = depth === 1 ? space + 1 : Math.round(depth * scale)
    const source = far ? length - depth : 0
    // One pixel under the design, so no gap shows between them.
    const start = far ? (upright ? y + height : x + width) - 1 : space + 1
    for (let done = 0, mirrored = true; done <= space; done += step, mirrored = !mirrored) {
      const at = far ? start + done : start - done - step
      ctx.save()
      if (upright) {
        ctx.translate(x, mirrored ? at + step : at)
        ctx.scale(1, mirrored ? -1 : 1)
        ctx.drawImage(post, 0, source, post.width, depth, 0, 0, width, step)
      } else {
        ctx.translate(mirrored ? at + step : at, y)
        ctx.scale(mirrored ? -1 : 1, 1)
        ctx.drawImage(post, source, 0, depth, post.height, 0, 0, step, height)
      }
      ctx.restore()
    }
  }
  edge(true, false)
  edge(true, true)
  edge(false, false)
  edge(false, true)
  ctx.drawImage(post, x, y, width, height)
  return canvas
}
