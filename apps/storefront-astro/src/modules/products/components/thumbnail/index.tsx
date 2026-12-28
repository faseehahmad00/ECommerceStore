import { storeShortName } from "@lib/store-config"
import { Container, clx } from "@modules/common/components/ui"
import Image from "@lib/router/image"
import React from "react"

import PlaceholderImage from "@modules/common/icons/placeholder-image"

type ThumbnailProps = {
  thumbnail?: string | null
  images?: { url?: string }[] | null
  size?: "small" | "medium" | "large" | "full" | "square"
  isFeatured?: boolean
  className?: string
  alt?: string
  priority?: boolean
  "data-testid"?: string
}

const Thumbnail: React.FC<ThumbnailProps> = ({
  thumbnail,
  images,
  size = "small",
  className,
  alt = "",
  priority = false,
  "data-testid": dataTestid,
}) => {
  const initialImage = thumbnail || images?.[0]?.url

  return (
    <Container
      className={clx(
        "relative w-full overflow-hidden p-4 bg-ui-bg-subtle shadow-elevation-card-rest rounded-large group-hover:shadow-elevation-card-hover transition-shadow ease-in-out duration-150",
        className,
        {
          "aspect-[1/1]": true,
          "w-[180px]": size === "small",
          "w-[290px]": size === "medium",
          "w-[440px]": size === "large",
          "w-full": size === "full" || size === "square",
        }
      )}
      data-testid={dataTestid}
    >
      <ImageOrPlaceholder
        image={initialImage}
        size={size}
        alt={alt}
        priority={priority}
      />
    </Container>
  )
}

const ImageOrPlaceholder = ({
  image,
  size,
  alt,
  priority,
}: Pick<ThumbnailProps, "size" | "alt" | "priority"> & { image?: string }) => {
  return image ? (
    <Image
      src={image}
      alt={alt ?? ""}
      className="absolute inset-0 object-contain object-center"
      draggable={false}
      quality={70}
      priority={priority}
      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 200px, 240px"
      fill
    />
  ) : (
    <div className="w-full h-full absolute inset-0 flex flex-col items-center justify-center gap-1 bg-brand-50 text-brand-700">
      <PlaceholderImage size={size === "small" ? 16 : 24} />
      <span className="px-2 text-center text-[10px] font-semibold uppercase tracking-wide">
        {storeShortName()}
      </span>
    </div>
  )
}

export default Thumbnail
