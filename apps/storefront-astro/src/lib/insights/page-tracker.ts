/**
 * Page-level tracking, loaded as a tiny deferred module script on every page
 * (no React hydration). It runs right after the HTML is parsed, so short
 * visits are counted too, and it never blocks rendering.
 */
import { firstTimeOnDevice, firstTimeThisSession, trackInsight } from "./track"

const PRODUCT_RE = /\/products\/([^/?#]+)/
const ORDER_RE = /\/order\/([^/?#]+)\/confirmed/
const LOCATION_EVENT = "store:locationchange"

// Query parameters left out of the recorded path: how a visitor arrived,
// which variant is picked, and anything private (reset and verify tokens,
// emails, payment references). Changing only these is not a new page view.
const NOISE_PARAMS =
  /^(utm_[a-z]+|gclid|gbraid|wbraid|fbclid|msclkid|ttclid|v_id|ref|token|email|cart_id|payment_intent|payment_intent_client_secret|redirect_status|redirectresult|cn)$/i

let lastKey = ""
const LAST_SEARCH_KEY = "store_last_search"

// Pages are full loads, so the last search is kept for the browser tab.
function readLastSearch(): string {
  try {
    return sessionStorage.getItem(LAST_SEARCH_KEY) || ""
  } catch {
    return ""
  }
}

function writeLastSearch(value: string) {
  try {
    sessionStorage.setItem(LAST_SEARCH_KEY, value)
  } catch {
    // Storage blocked: a repeat search may be counted twice.
  }
}

function cleanSearch(search: string): string {
  const params = new URLSearchParams(search)
  for (const name of [...params.keys()]) {
    if (NOISE_PARAMS.test(name)) {
      params.delete(name)
    }
  }
  const rest = params.toString()
  return rest ? `?${rest}` : ""
}

function searchResults(): number | undefined {
  const raw = document
    .querySelector("[data-insights-results]")
    ?.getAttribute("data-insights-results")
  if (raw == null || raw === "") {
    return undefined
  }
  const value = Number(raw)
  return Number.isFinite(value) ? value : undefined
}

function trackPage() {
  const { pathname, search } = window.location
  const product = pathname.match(PRODUCT_RE)
  // A product page is one view whatever variant is selected.
  const key = product ? pathname : `${pathname}${cleanSearch(search)}`
  if (key === lastKey) {
    return
  }
  lastKey = key

  const order = pathname.match(ORDER_RE)
  if (order?.[1]) {
    // One completion per order, however often the confirmation is reopened.
    if (firstTimeOnDevice(`order_${order[1]}`)) {
      trackInsight({ type: "checkout_completed", path: key, order_id: order[1] })
    } else {
      trackInsight({ type: "page_view", path: key })
    }
  } else {
    if (product?.[1]) {
      trackInsight({
        type: "product_view",
        path: key,
        product_handle: decodeURIComponent(product[1]),
      })
    } else {
      trackInsight({ type: "page_view", path: key })
    }
  }

  // One search per query: paging or sorting the results is not a new search.
  const params = new URLSearchParams(search)
  const query = params.get("q")?.trim().toLowerCase()
  const searchKey = query ? `${pathname}|${query}` : ""
  const isRefinement = ["page", "sortBy", "sort"].some((name) => params.has(name))
  if (query && !(isRefinement && searchKey === readLastSearch())) {
    const results = searchResults()
    writeLastSearch(searchKey)
    trackInsight({
      type: "search",
      path: key,
      metadata: {
        query: query.slice(0, 120),
        ...(results !== undefined ? { results } : {}),
      },
    })
  }

  if (
    /\/checkout(\/|$)/.test(pathname) &&
    firstTimeThisSession("checkout_started")
  ) {
    trackInsight({ type: "checkout_started", path: key })
  }
}

try {
  if (document.body?.dataset.insights !== "off") {
    trackPage()
    window.addEventListener("popstate", trackPage)
    window.addEventListener(LOCATION_EVENT, trackPage)
  }
} catch {
  // Analytics never interrupts the shopper.
}
