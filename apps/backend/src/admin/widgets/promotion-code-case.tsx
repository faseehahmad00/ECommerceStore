import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useEffect } from "react"

function isPromotionCodeField(target: EventTarget | null): target is HTMLInputElement {
  if (!(target instanceof HTMLInputElement)) {
    return false
  }
  if (target.name !== "code") {
    return false
  }
  return window.location.pathname.includes("/promotions")
}

/**
 * Uppercase the Medusa promotion code field while it is typed.
 * Create and edit forms live in the dashboard package, so this listens
 * on those routes instead of replacing the form.
 */
const PromotionCodeCase = () => {
  useEffect(() => {
    const onInput = (event: Event) => {
      const input = event.target
      if (!isPromotionCodeField(input)) {
        return
      }
      const next = input.value.toUpperCase()
      if (next === input.value) {
        return
      }
      const start = input.selectionStart
      const end = input.selectionEnd
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )?.set
      setter?.call(input, next)
      input.dispatchEvent(new Event("input", { bubbles: true }))
      if (start != null && end != null) {
        input.setSelectionRange(start, end)
      }
    }

    document.addEventListener("input", onInput, true)
    return () => document.removeEventListener("input", onInput, true)
  }, [])

  return null
}

export const config = defineWidgetConfig({
  zone: "topbar",
})

export default PromotionCodeCase
