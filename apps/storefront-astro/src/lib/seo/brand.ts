import { storeName } from "@lib/store-config"

/** Slug used in `/brands/[handle]` URLs. */
export function slugifyBrand(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64)
}

export function brandHref(brand: string): string {
  return `/brands/${slugifyBrand(brand)}`
}

export function resolveBrandName(
  handle: string,
  brands: Array<{ name: string }>
): string | null {
  const needle = handle.trim().toLowerCase()
  if (!needle) {
    return null
  }
  const exact = brands.find((c) => slugifyBrand(c.name) === needle)
  if (exact) {
    return exact.name
  }
  // Tolerate older store?brand=Name deep links that used raw names.
  const byName = brands.find(
    (c) => c.name.trim().toLowerCase() === needle.replace(/-/g, " ")
  )
  return byName?.name || null
}

/** `brandUr` is the Urdu brand name for the Urdu copy (defaults to `brand`). */
export function brandPageCopy(brand: string, brandUr: string = brand) {
  return {
    title: `${brand} products`,
    titleUr: `${brandUr} کی مصنوعات`,
    description: `Shop ${brand} products at ${storeName()}.`,
    descriptionUr: `${storeName()} پر ${brandUr} کی مصنوعات خریدیں۔`,
  }
}
