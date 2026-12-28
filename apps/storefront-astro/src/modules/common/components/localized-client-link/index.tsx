import React from "react"

import { useLocale } from "@lib/i18n"
import { localizedPath, type SiteLocale } from "@lib/router/locale"
import Link from "@lib/router/link"

/**
 * Link to a store page. Adds the country prefix (/pk) and, on Urdu pages, the
 * Urdu prefix (/pk/ur) so visitors stay in the language they chose.
 * Pass `locale` to link to a specific language version.
 */
const LocalizedClientLink = ({
  children,
  href,
  locale,
  ...props
}: {
  children?: React.ReactNode
  href: string
  locale?: SiteLocale
  className?: string
  onClick?: () => void
  passHref?: true
  [x: string]: unknown
}) => {
  const current = useLocale()
  return (
    <Link href={localizedPath(href, locale ?? current)} {...props}>
      {children}
    </Link>
  )
}

export default LocalizedClientLink
