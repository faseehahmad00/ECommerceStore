/** Splits products over as few images as possible, evenly: 7 by 6 gives 4 and 3. */
export function groupProducts<T>(products: T[], most: number): T[][] {
  const groups = Math.ceil(products.length / most)
  let start = 0
  return Array.from({ length: groups }, (_, i) => {
    const count = Math.ceil((products.length - start) / (groups - i))
    start += count
    return products.slice(start - count, start)
  })
}
