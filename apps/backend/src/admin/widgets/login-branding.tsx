import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useEffect } from "react"

/** Shows the icon from Store Front Assets on the login page and the browser tab. */
const LoginBranding = () => {
  useEffect(() => {
    let active = true
    fetch("/storefront-config")
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        const { logos, business } = body?.settings ?? {}
        const icon: string | undefined = logos?.icon || logos?.favicon
        if (!active || !icon) {
          return
        }
        const svg = document.querySelector('svg[viewBox="0 0 400 400"]')
        if (svg) {
          const image = document.createElement("img")
          image.src = icon
          image.alt = business?.name ?? ""
          image.style.cssText = "width:50px;height:50px;object-fit:contain;border-radius:10px"
          svg.replaceWith(image)
        }
        const link =
          document.head.querySelector<HTMLLinkElement>('link[rel="icon"]') ??
          document.head.appendChild(Object.assign(document.createElement("link"), { rel: "icon" }))
        link.href = icon
      })
      // The login page works without the icon.
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  return null
}

export const config = defineWidgetConfig({
  zone: "login.before",
})

export default LoginBranding
