import { useLocale, useT } from "@lib/i18n"
import { localizedPath } from "@lib/router/locale"
import { MagnifyingGlass } from "@medusajs/icons"

/**
 * Plain GET form to the store search: works before (and without) JavaScript.
 */
const HomeSearch = ({ embedded = false }: { embedded?: boolean }) => {
  const t = useT()
  const locale = useLocale()

  const form = (
    <form
      action={localizedPath("/store", locale)}
      method="get"
      className="flex h-12 items-center gap-2 rounded-xl border border-grey-20 bg-white ps-3 pe-1.5 shadow-sm focus-within:border-brand-600"
      role="search"
    >
      <MagnifyingGlass className="h-5 w-5 shrink-0 text-grey-50" aria-hidden />
      <label htmlFor="home-search" className="sr-only">
        {t("shell.search")}
      </label>
      <input
        id="home-search"
        type="search"
        name="q"
        enterKeyHint="search"
        autoComplete="off"
        placeholder={t("shell.searchPlaceholder")}
        className="h-11 w-full min-w-0 bg-transparent text-base text-grey-90 outline-none placeholder:text-grey-50"
        data-testid="home-search-input"
      />
      <button
        type="submit"
        className="h-9 shrink-0 rounded-md bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
      >
        {t("shell.searchButton")}
      </button>
    </form>
  )

  if (embedded) {
    return form
  }

  return <section className="content-container pb-4 sm:pb-6">{form}</section>
}

export default HomeSearch
