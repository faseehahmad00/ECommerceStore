import { brandLang, displayBrand } from "@lib/util/localized-names"
import type { StoreSearchHit } from "@lib/util/store-search-hit"
import { displayTitle, titleLang } from "@lib/util/translation-status"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"
import HitPrice from "@modules/store/components/store-hits/price"

type ListingGridProps = {
  hits: StoreSearchHit[]
  currencyCode: string
  locale?: string
}

const altFor = (hit: StoreSearchHit, locale: string) =>
  [displayTitle(hit, locale), displayBrand(hit.brand, locale, hit)].filter(Boolean).join(" · ")

/** Server-rendered product grid: every card is a real link in the HTML. */
export default function ListingGrid({ hits, currencyCode, locale = "en" }: ListingGridProps) {
  return (
    <ul
      className="grid w-full grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 xl:grid-cols-4"
      data-testid="products-list"
    >
      {hits.map((hit, index) => (
        <li
          key={hit.objectID}
          className="min-w-0"
          style={index >= 8 ? { contentVisibility: "auto", containIntrinsicSize: "auto 320px" } : undefined}
        >
          <LocalizedClientLink href={`/products/${hit.handle}`} className="group block">
            <Thumbnail
              thumbnail={hit.thumbnail}
              alt={altFor(hit, locale)}
              size="square"
              priority={index < 2}
              className="rounded-lg border border-grey-20 bg-white p-2 shadow-none"
            />
            <div className="mt-2.5 space-y-1">
              {hit.brand ? (
                <p
                  className="truncate text-[11px] font-semibold uppercase tracking-wide text-brand-600"
                  lang={brandLang(locale, hit)}
                >
                  {displayBrand(hit.brand, locale, hit)}
                </p>
              ) : null}
              <h3 className="line-clamp-2 text-sm font-medium leading-5 text-grey-90 group-hover:text-brand-700" lang={titleLang(hit, locale)} dir={titleLang(hit, locale) === "ur" ? undefined : "auto"}>
                {displayTitle(hit, locale)}
              </h3>
              <HitPrice hit={hit} currencyCode={currencyCode} />
            </div>
          </LocalizedClientLink>
        </li>
      ))}
    </ul>
  )
}
