import { useT } from "@lib/i18n"
import type { HttpTypes } from "@medusajs/types"
import CartTotals from "@modules/common/components/cart-totals"
import { Heading } from "@modules/common/components/ui"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OnboardingCta from "@modules/order/components/onboarding-cta"
import OrderDetails from "@modules/order/components/order-details"
import PaymentDetails from "@modules/order/components/payment-details"
import ShippingDetails from "@modules/order/components/shipping-details"

type OrderCompletedAppProps = {
  order: HttpTypes.StoreOrder
  revealPersonal?: boolean
  isOnboarding?: boolean
}

export default function OrderCompletedApp({
  order,
  revealPersonal = false,
  isOnboarding = false,
}: OrderCompletedAppProps) {
  const t = useT()
  return (
    <div className="min-h-[calc(100vh-64px)] py-6">
      <div className="content-container flex h-full w-full max-w-4xl flex-col items-center justify-center gap-y-10">
        {isOnboarding && <OnboardingCta orderId={order.id} />}
        <div
          className="flex h-full w-full max-w-4xl flex-col gap-4 bg-white py-6 sm:py-10"
          data-testid="order-complete-container"
        >
          <Heading level="h1" className="mb-4 flex flex-col gap-y-3 text-2xl text-ui-fg-base sm:text-3xl">
            <span>{t("confirmed.thanks")}</span>
            <span>{t("confirmed.placed")}</span>
          </Heading>
          <OrderDetails order={order} revealPersonal={revealPersonal} />
          <Heading level="h2" className="flex flex-row text-2xl sm:text-3xl">
            {t("cart.summary")}
          </Heading>
          <Items order={order} />
          <CartTotals totals={order} />
          <ShippingDetails order={order} revealPersonal={revealPersonal} />
          <PaymentDetails order={order} revealPersonal={revealPersonal} />
          <Help />
        </div>
      </div>
    </div>
  )
}
