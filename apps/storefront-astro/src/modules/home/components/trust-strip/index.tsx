import { storeName, storeSettings } from "@lib/store-config"

/** Short selling points under the hero (Store Front Assets -> Home page). */
export default function TrustStrip() {
  const items = storeSettings().home.highlights

  if (!items.length) {
    return null
  }

  return (
    <section className="border-y border-grey-20 bg-brand-50" aria-label={storeName()}>
      <ul className="content-container grid grid-cols-2 gap-x-4 gap-y-3 py-5 sm:grid-cols-4 sm:py-7">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2 text-sm font-semibold leading-5 text-brand-800">
            <span aria-hidden className="mt-0.5 text-brand-600">
              ✓
            </span>
            <span dir="auto">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
