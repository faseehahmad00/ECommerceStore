import { useLocale } from "@lib/i18n"
import { productImageAlt } from "@lib/seo/product-image-alt"
import { HttpTypes } from "@medusajs/types"
import { Container } from "@modules/common/components/ui"
import Image from "@lib/router/image"

type ImageGalleryProps = {
  images: HttpTypes.StoreProductImage[]
  productTitle?: string
  product?: HttpTypes.StoreProduct
}

const ImageGallery = ({ images, productTitle, product }: ImageGalleryProps) => {
  const locale = useLocale()
  return (
    <div className="flex items-start relative">
      <div className="flex flex-col flex-1 small:mx-16 gap-y-4">
        {images.map((image, index) => {
          return (
            <Container
              key={image.id}
              className="relative aspect-square w-full overflow-hidden bg-ui-bg-subtle"
              id={image.id}
            >
              {!!image.url && (
                <Image
                  src={image.url}
                  priority={index === 0}
                  quality={75}
                  className="absolute inset-0 rounded-rounded object-contain"
                  alt={
                    product
                      ? productImageAlt(product, index, locale)
                      : productTitle
                        ? `${productTitle}${index > 0 ? ` image ${index + 1}` : ""}`
                        : `Product image ${index + 1}`
                  }
                  fill
                  sizes="(max-width: 576px) 92vw, (max-width: 992px) 480px, 800px"
                />
              )}
            </Container>
          )
        })}
      </div>
    </div>
  )
}

export default ImageGallery
