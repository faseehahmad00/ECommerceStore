import { REFRESH_EVENT } from "@lib/router/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

/**
 * Island state seeded from server props that re-loads itself when code calls
 * router.refresh() (after a cart or account mutation), instead of reloading
 * the page and losing what the customer has typed.
 */
export function useServerData<T>(initial: T, load: () => Promise<T>) {
  const [data, setData] = useState<T>(initial)
  const loadRef = useRef(load)
  loadRef.current = load

  const reload = useCallback(async () => {
    try {
      setData(await loadRef.current())
    } catch {
      window.location.reload()
    }
  }, [])

  useEffect(() => {
    const onRefresh = (event: Event) => {
      event.preventDefault()
      void reload()
    }
    window.addEventListener(REFRESH_EVENT, onRefresh)
    return () => window.removeEventListener(REFRESH_EVENT, onRefresh)
  }, [reload])

  return [data, reload] as const
}
