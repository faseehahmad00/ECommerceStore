type ProductLike = {
  metadata?: Record<string, unknown> | null
  options?:
    | {
        id?: string | null
        title?: string | null
        values?: { value?: string | null }[] | null
      }[]
    | null
  variants?:
    | {
        title?: string | null
        options?: { option_id?: string | null; value?: string | null }[] | null
      }[]
    | null
}

/** Brand of a product: the `brand` key in the product's metadata. */
export const getProductBrand = (
  product: Pick<ProductLike, "metadata"> | null | undefined
): string | null => {
  const value = product?.metadata?.brand
  return typeof value === "string" && value.trim() ? value.trim() : null
}

/** Medusa gives products without choices one "Default" option. */
const isPlaceholder = (value: string) => /^default( (option|variant))?( value)?$/i.test(value)

/** Choices of the product's first option, e.g. ["S", "M", "L"], for cards. */
export const optionLabels = (product: ProductLike | null | undefined): string[] => {
  const option = product?.options?.[0]
  const values = (option?.values ?? []).map((value) => value.value)
  const fromVariants = (product?.variants ?? []).flatMap((variant) =>
    (variant.options ?? [])
      .filter((entry) => !option?.id || entry.option_id === option.id)
      .slice(0, 1)
      .map((entry) => entry.value)
  )
  const titles = (product?.variants ?? []).map((variant) => variant.title)
  for (const list of [values, fromVariants, titles]) {
    const labels = [
      ...new Set(
        list
          .map((value) => value?.trim())
          .filter((value): value is string => Boolean(value) && !isPlaceholder(value!))
      ),
    ]
    if (labels.length) return labels
  }
  return []
}
