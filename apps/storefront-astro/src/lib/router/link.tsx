import React from "react"

/**
 * Plain anchor with the props the storefront passed to next/link.
 * Next-only props (prefetch, scroll, replace, passHref, legacyBehavior) are dropped.
 */
type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string | { pathname?: string; query?: Record<string, string> }
  prefetch?: boolean | null
  scroll?: boolean
  replace?: boolean
  passHref?: boolean
  legacyBehavior?: boolean
  [key: `data-${string}`]: unknown
}

const toHref = (href: LinkProps["href"]) => {
  if (typeof href === "string") return href
  const query = href.query ? `?${new URLSearchParams(href.query)}` : ""
  return `${href.pathname || ""}${query}`
}

const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, prefetch, scroll, replace, passHref, legacyBehavior, ...rest },
  ref
) {
  const prefetchAttr = prefetch === false ? { "data-astro-prefetch": "false" } : {}
  return <a ref={ref} href={toHref(href)} {...prefetchAttr} {...rest} />
})

export default Link
