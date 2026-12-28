import React from "react"

import { imageUrl, IMAGE_WIDTHS } from "@lib/util/image-url"

/**
 * Responsive <img> served through /img (sharp, WebP, disk-cached, immutable).
 * Accepts the props the storefront used with next/image.
 */
type ImageProps = Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height"> & {
  src: string
  alt: string
  width?: number
  height?: number
  fill?: boolean
  sizes?: string
  quality?: number
  priority?: boolean
  placeholder?: string
  unoptimized?: boolean
}

export default function Image({
  src,
  alt,
  width,
  height,
  fill,
  sizes,
  quality = 70,
  priority = false,
  placeholder: _placeholder,
  unoptimized,
  style,
  ...rest
}: ImageProps) {
  const optimizable = !unoptimized && /^https?:\/\//.test(src)

  let srcSet: string | undefined
  let finalSrc = src
  if (optimizable) {
    if (width && !fill) {
      const one = imageUrl(src, width, quality)
      const two = imageUrl(src, Math.min(width * 2, 1080), quality)
      srcSet = `${one} 1x, ${two} 2x`
      finalSrc = one
    } else {
      srcSet = IMAGE_WIDTHS.map((w) => `${imageUrl(src, w, quality)} ${w}w`).join(", ")
      finalSrc = imageUrl(src, 640, quality)
    }
  }

  const fillStyle: React.CSSProperties | undefined = fill
    ? { position: "absolute", inset: 0, width: "100%", height: "100%" }
    : undefined

  return (
    <img
      src={finalSrc}
      srcSet={srcSet}
      sizes={srcSet && !(width && !fill) ? sizes || "100vw" : undefined}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      // React 19 renders fetchPriority as the HTML fetchpriority attribute.
      fetchPriority={priority ? "high" : undefined}
      style={{ ...fillStyle, ...style }}
      {...rest}
    />
  )
}
