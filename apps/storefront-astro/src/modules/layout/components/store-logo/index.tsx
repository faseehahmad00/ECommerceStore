import { storeLogo, storeName } from "@lib/store-config"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"

type StoreLogoProps = {
  /** Which uploaded logo to show. The home page may use its own, larger one. */
  variant?: "header" | "hero"
  href?: string | null
  className?: string
  imgClassName?: string
  priority?: boolean
  onClick?: () => void
  "data-testid"?: string
}

/** The logo from Admin -> Store Front Assets, or the shop's name when there is none. */
const StoreLogo = ({
  variant = "header",
  href = "/",
  className,
  imgClassName,
  priority = false,
  onClick,
  "data-testid": testId = "nav-store-link",
}: StoreLogoProps) => {
  const src = storeLogo(variant)
  const content = src ? (
    <img
      src={src}
      alt={storeName()}
      className={clx(
        "w-auto max-w-full object-contain object-left rtl:object-right",
        href !== null && "h-full",
        imgClassName
      )}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
    />
  ) : (
    <span className="truncate text-xl font-semibold tracking-tight text-brand-800" dir="auto">
      {storeName()}
    </span>
  )

  if (href === null) {
    return content
  }

  return (
    <LocalizedClientLink
      href={href}
      className={clx("inline-flex min-w-0 shrink items-center", className)}
      data-testid={testId}
      onClick={onClick}
    >
      {content}
    </LocalizedClientLink>
  )
}

export default StoreLogo
