"use client"

import { MagnifyingGlass } from "@medusajs/icons"
import Link from "@lib/router/link"
import { useParams } from "@lib/router/navigation"
import { localizedPath } from "@lib/router/locale"
import { useLocale, useT } from "@lib/i18n"
import { useCallback, useEffect, useRef, useState } from "react"
import type { SearchClient } from "instantsearch.js"
import {
  Configure,
  type ConfigureProps,
  InstantSearch,
  useHits,
  useInstantSearch,
  useSearchBox,
} from "react-instantsearch"

import useSearchSettled from "@lib/hooks/use-search-settled"
import useToggleState from "@lib/hooks/use-toggle-state"
import { PRODUCT_INDEX_NAME, searchClient } from "@lib/search-client"
import { Text } from "@modules/common/components/ui"
import SearchDrawer from "./drawer"
import SearchHit, { ProductHit } from "./hit"

// instantsearch types its props without the Algolia parameters it accepts.
const SEARCH_PARAMETERS = { hitsPerPage: 12 } as ConfigureProps
const DEBOUNCE_MS = 250

const SearchPanel = ({ onNavigate }: { onNavigate: () => void }) => {
  const t = useT()
  const timer = useRef<number | undefined>(undefined)

  const queryHook = useCallback(
    (nextQuery: string, search: (value: string) => void) => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => search(nextQuery), DEBOUNCE_MS)
    },
    []
  )

  const { query, refine } = useSearchBox({ queryHook })
  const { items } = useHits<ProductHit>()
  const { status, error, refresh } = useInstantSearch()
  const { isSettled } = useSearchSettled()

  const [inputValue, setInputValue] = useState(query)
  const [latchedError, setLatchedError] = useState<string | null>(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (status === "error") {
      setLatchedError(error?.message || "Couldn't search products.")
      return
    }
    if (status === "idle" && isSettled) {
      setLatchedError(null)
    }
  }, [status, error, isSettled])

  const hasInput = Boolean(inputValue.trim())
  const isPending = inputValue.trim() !== query.trim()
  const hasResults = Boolean(query.trim()) && items.length > 0

  const onRetry = () => {
    setLatchedError(null)
    refresh()
  }

  return (
    <>
      <div className="flex items-center gap-x-3 border-b border-ui-border-base px-4">
        <MagnifyingGlass className="shrink-0 text-ui-fg-muted" />
        <input
          type="search"
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value)
            refine(event.target.value)
          }}
          placeholder={t("search.placeholder")}
          aria-label={t("search.placeholder")}
          autoFocus
          className="txt-medium w-full bg-transparent py-4 text-base text-ui-fg-base outline-none placeholder:text-ui-fg-muted"
          data-testid="search-input"
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {!hasInput ? (
          <Text
            className="px-4 py-6 text-center text-ui-fg-muted"
            data-testid="search-empty"
          >
            {t("search.start")}
          </Text>
        ) : latchedError ? (
          <div
            className="flex flex-col items-center gap-3 px-4 py-6 text-center"
            data-testid="search-error"
            role="alert"
          >
            <Text className="text-ui-fg-error">
              {t("search.error")}
              {latchedError ? `: ${latchedError}` : "."}
            </Text>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
              data-testid="search-retry"
            >
              {t("list.retry")}
            </button>
          </div>
        ) : !isSettled || isPending ? (
          <Text
            className="px-4 py-6 text-center text-ui-fg-muted"
            data-testid="search-loading"
          >
            {t("search.searching")}
          </Text>
        ) : hasResults ? (
          <ul className="py-2" data-testid="search-results">
            {items.map((hit) => (
              <SearchHit key={hit.objectID} hit={hit} onNavigate={onNavigate} />
            ))}
          </ul>
        ) : !query.trim() ? (
          <Text
            className="px-4 py-6 text-center text-ui-fg-muted"
            data-testid="search-loading"
          >
            {t("search.searching")}
          </Text>
        ) : (
          <Text
            className="px-4 py-6 text-center text-ui-fg-subtle"
            data-testid="search-no-results"
          >
            {t("search.none", { query })}
          </Text>
        )}
      </div>
    </>
  )
}

const Search = () => {
  const { state: isOpen, open, close } = useToggleState()
  const t = useT()
  const locale = useLocale()
  const { countryCode } = useParams<{ countryCode: string }>()

  return (
    <>
      {/* A real link so search works without JavaScript; with JS it opens the drawer instead. */}
      <Link
        href={localizedPath("/search", locale, countryCode)}
        onClick={(event) => {
          event.preventDefault()
          open()
        }}
        aria-label={t("search.placeholder")}
        className="flex h-11 w-11 items-center justify-center hover:text-ui-fg-base"
        data-testid="nav-search-button"
      >
        <MagnifyingGlass />
      </Link>

      <SearchDrawer isOpen={isOpen} close={close}>
        <InstantSearch
          indexName={PRODUCT_INDEX_NAME}
          searchClient={searchClient as unknown as SearchClient}
          future={{ preserveSharedStateOnUnmount: true }}
        >
          <Configure {...SEARCH_PARAMETERS} />
          <SearchPanel onNavigate={close} />
        </InstantSearch>
      </SearchDrawer>
    </>
  )
}

export default Search
