import { retrieveCart } from "@lib/data/cart"
import { useServerData } from "@lib/hooks/use-server-data"
import { useLocale } from "@lib/i18n"
import { localizedPath } from "@lib/router/locale"
import type { HttpTypes } from "@medusajs/types"
import CheckoutForm, { type CheckoutCountry } from "@modules/checkout/components/checkout-form"
import PaymentWrapper from "@modules/checkout/components/payment-wrapper"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import { useEffect } from "react"

type CheckoutAppProps = {
  cart: HttpTypes.StoreCart
  customer: HttpTypes.StoreCustomer | null
  cities: readonly string[]
  countries: CheckoutCountry[]
}

/** The whole checkout is one island so payment, totals and the form share state. */
export default function CheckoutApp({ cart: initialCart, customer, cities, countries }: CheckoutAppProps) {
  const locale = useLocale()
  const [cart] = useServerData<HttpTypes.StoreCart | null>(initialCart, () => retrieveCart())

  useEffect(() => {
    if (!cart || !cart.items?.length) {
      window.location.assign(localizedPath("/cart", locale))
    }
  }, [cart, locale])

  if (!cart) return null

  return (
    <div className="content-container grid grid-cols-1 gap-x-16 gap-y-6 py-6 sm:py-10 lg:grid-cols-[1fr_400px] xl:gap-x-24">
        <PaymentWrapper cart={cart}>
          <div className="w-full min-w-0">
            <CheckoutForm cart={cart} customer={customer} cities={cities} countries={countries} />
          </div>
        </PaymentWrapper>
        <div className="min-w-0">
          <CheckoutSummary cart={cart} />
        </div>
    </div>
  )
}
