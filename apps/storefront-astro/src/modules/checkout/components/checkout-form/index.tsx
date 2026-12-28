"use client"

import {
  completeCheckout,
  saveCheckoutAddress,
  selectCheckoutShipping,
  type CheckoutShipping,
} from "@lib/data/cart"
import { useLocale, useT } from "@lib/i18n"
import { trackInsight } from "@lib/insights/track"
import { defaultCountry, localizedPath } from "@lib/router/locale"
import { useRouter } from "@lib/router/navigation"
import {
  bankTransferDiscountPercent,
  bankTransferEnabled,
  cashOnDeliveryEnabled,
  type CheckoutPaymentMethod,
} from "@lib/util/bank-transfer"
import { convertToLocale } from "@lib/util/money"
import { normalizePhone } from "@lib/util/phone"
import type { CheckoutState } from "@lib/util/place-order-result"
import type { HttpTypes } from "@medusajs/types"
import ErrorMessage from "@modules/checkout/components/error-message"
import BankTransferDetails from "@modules/common/components/bank-transfer-details"
import Input from "@modules/common/components/input"
import { Button, Heading, Text } from "@modules/common/components/ui"
import { useActionState, useEffect, useRef, useState } from "react"

export type CheckoutCountry = { code: string; name: string }

type CheckoutFormProps = {
  cart: HttpTypes.StoreCart
  customer?: HttpTypes.StoreCustomer | null
  /** Countries of the cart's region. */
  countries: CheckoutCountry[]
  /** Suggestions from the courier, when there are any. */
  cities?: readonly string[]
}

const fullNameOf = (person?: { first_name?: string | null; last_name?: string | null } | null) =>
  [person?.first_name, person?.last_name]
    .filter((part) => part && part !== "-")
    .join(" ")
    .trim()

export default function CheckoutForm({ cart, customer, countries, cities }: CheckoutFormProps) {
  const router = useRouter()
  const t = useT()
  const locale = useLocale()
  const saved = customer?.addresses?.[0]
  const current = cart.shipping_address
  const startCountry = [current?.country_code, saved?.country_code, defaultCountry()].find((code) =>
    countries.some((country) => country.code === code?.toLowerCase())
  )

  const [address, setAddress] = useState({
    full_name: fullNameOf(current) || fullNameOf(customer) || fullNameOf(saved),
    phone: current?.phone || customer?.phone || saved?.phone || "",
    address_1: current?.address_1 || saved?.address_1 || "",
    address_2: current?.address_2 || saved?.address_2 || "",
    city: current?.city || saved?.city || "",
    province: current?.province || saved?.province || "",
    postal_code: current?.postal_code || saved?.postal_code || "",
    country_code: startCountry?.toLowerCase() || countries[0]?.code || defaultCountry(),
  })
  const [email, setEmail] = useState(cart.email || customer?.email || "")
  const [notes, setNotes] = useState(
    typeof cart.metadata?.notes === "string" ? cart.metadata.notes : ""
  )
  const [saveAddress, setSaveAddress] = useState(true)
  const field = (name: keyof typeof address) => ({
    name,
    value: address[name],
    onChange: (event: { target: { value: string } }) =>
      setAddress((previous) => ({ ...previous, [name]: event.target.value })),
  })

  /* ------------------------------------------------------------- delivery */

  const [shipping, setShipping] = useState<CheckoutShipping | null>(null)
  const [shippingPending, setShippingPending] = useState(false)
  const [shippingError, setShippingError] = useState<string | null>(null)
  const lastDestination = useRef("")
  const request = useRef(0)

  const runShipping = async (work: () => Promise<CheckoutShipping>) => {
    const id = ++request.current
    setShippingPending(true)
    setShippingError(null)
    try {
      const result = await work()
      if (id !== request.current) return
      setShipping(result)
      router.refresh()
    } catch (error: unknown) {
      if (id !== request.current) return
      setShipping(null)
      lastDestination.current = ""
      setShippingError(error instanceof Error ? error.message : t("checkout.shippingError"))
    } finally {
      if (id === request.current) setShippingPending(false)
    }
  }

  /** Delivery methods and prices depend on these fields, so save them first. */
  const updateDestination = (next = address) => {
    const destination = [next.country_code, next.province, next.postal_code, next.city]
      .map((part) => part.trim().toLowerCase())
      .join("|")
    if (!next.city.trim() || destination === lastDestination.current) return
    lastDestination.current = destination
    void runShipping(() => saveCheckoutAddress(next))
  }

  // A returning customer's address is already filled in: load the methods now.
  useEffect(() => {
    updateDestination()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* -------------------------------------------------------------- payment */

  const percent = bankTransferDiscountPercent()
  const methods: CheckoutPaymentMethod[] = [
    ...(cashOnDeliveryEnabled() ? (["cod"] as const) : []),
    ...(bankTransferEnabled() ? (["bank_transfer"] as const) : []),
  ]
  const savedMethod = methods.find((method) => method === cart.metadata?.payment_method)
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod | undefined>(
    savedMethod ?? methods[0]
  )
  const [promoPending, setPromoPending] = useState(false)
  const [promoError, setPromoError] = useState<string | null>(null)

  const selectPaymentMethod = async (method: CheckoutPaymentMethod) => {
    setPaymentMethod(method)
    setPromoError(null)
    setPromoPending(true)
    try {
      const response = await fetch("/api/cart/payment-method", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ method }),
      })
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!response.ok || data.ok === false) {
        setPromoError(data.error || t("checkout.promoError"))
        return
      }
      router.refresh()
    } catch {
      setPromoError(t("checkout.promoError"))
    } finally {
      setPromoPending(false)
    }
  }

  // The discount belongs to the method, so apply it when that method is preselected.
  useEffect(() => {
    if (paymentMethod && paymentMethod !== cart.metadata?.payment_method) {
      void selectPaymentMethod(paymentMethod)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* --------------------------------------------------------------- submit */

  const [result, formAction, isPending] = useActionState(completeCheckout, null as CheckoutState)
  const [slow, setSlow] = useState(false)
  const submitError = result && "error" in result ? result.error : null

  useEffect(() => {
    if (!isPending) return
    setSlow(false)
    const timer = window.setTimeout(() => setSlow(true), 45_000)
    return () => window.clearTimeout(timer)
  }, [isPending])

  useEffect(() => {
    if (!submitError) return
    setSlow(false)
    trackInsight({ type: "error", message: submitError, metadata: { source: "checkout" } })
  }, [result, submitError])

  const busy = isPending || shippingPending || promoPending
  const money = (amount: number) =>
    amount === 0
      ? t("totals.free")
      : convertToLocale({ amount, currency_code: cart.currency_code })

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <div>
        <Heading level="h2" className="text-2xl font-semibold text-grey-90">
          {t("checkout.delivery.title")}
        </Heading>
        <Text className="mt-2 text-sm text-grey-60">{t("checkout.delivery.intro")}</Text>
      </div>

      <Input
        label={t("checkout.fullName")}
        autoComplete="name"
        required
        data-testid="checkout-full-name"
        {...field("full_name")}
      />
      <Input
        label={t("checkout.mobile")}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        title={t("checkout.mobileHint")}
        dir="ltr"
        required
        data-testid="checkout-phone"
        {...field("phone")}
        onBlur={() =>
          setAddress((previous) => ({
            ...previous,
            phone: normalizePhone(previous.phone) ?? previous.phone,
          }))
        }
      />
      <Input
        label={t("checkout.email")}
        name="email"
        type="email"
        dir="ltr"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value.trim().toLowerCase())}
        data-testid="checkout-email"
      />
      {countries.length > 1 ? (
        <label className="flex flex-col gap-2 text-sm text-grey-70">
          {t("checkout.country")}
          <select
            name="country_code"
            autoComplete="country"
            value={address.country_code}
            onChange={(event) => {
              const next = { ...address, country_code: event.target.value }
              setAddress(next)
              updateDestination(next)
            }}
            className="h-11 rounded-md border border-ui-border-base bg-ui-bg-field px-3 text-base text-grey-90"
            data-testid="checkout-country"
          >
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="country_code" value={address.country_code} />
      )}
      <Input
        label={t("checkout.address")}
        autoComplete="address-line1"
        required
        data-testid="checkout-address"
        {...field("address_1")}
      />
      <Input
        label={t("checkout.landmark")}
        autoComplete="address-line2"
        data-testid="checkout-landmark"
        {...field("address_2")}
      />
      <Input
        label={t("checkout.city")}
        autoComplete="address-level2"
        list={cities?.length ? "checkout-cities" : undefined}
        required
        data-testid="checkout-city"
        {...field("city")}
        onBlur={() => updateDestination()}
      />
      {cities?.length ? (
        <datalist id="checkout-cities">
          {cities.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
      ) : null}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          label={t("checkout.region")}
          autoComplete="address-level1"
          data-testid="checkout-province"
          {...field("province")}
          onBlur={() => updateDestination()}
        />
        <Input
          label={t("checkout.postalCode")}
          autoComplete="postal-code"
          dir="ltr"
          data-testid="checkout-postal-code"
          {...field("postal_code")}
          onBlur={() => updateDestination()}
        />
      </div>

      <div className="flex w-full flex-col">
        <label className="mb-2 txt-compact-medium-plus" htmlFor="checkout-notes">
          {t("checkout.notes")}
        </label>
        <textarea
          id="checkout-notes"
          name="notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          placeholder={t("checkout.notesPlaceholder")}
          className="w-full rounded-lg border border-grey-20 bg-grey-5 px-3.5 py-3 text-base text-grey-90 outline-none focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-100 sm:text-sm"
          data-testid="checkout-notes"
        />
      </div>

      {customer ? (
        <label className="flex items-center gap-2 text-sm text-grey-70">
          <input
            type="checkbox"
            name="save_address"
            checked={saveAddress}
            onChange={(event) => setSaveAddress(event.target.checked)}
            className="h-4 w-4 rounded border-grey-30"
          />
          {t("checkout.saveAddress")}
        </label>
      ) : null}

      <fieldset
        className="rounded-xl border border-grey-20 bg-grey-5 p-4"
        data-testid="checkout-shipping"
        aria-busy={shippingPending}
      >
        <legend className="sr-only">{t("checkout.shippingMethod")}</legend>
        <Text className="text-sm font-semibold text-grey-90">{t("checkout.shippingMethod")}</Text>
        {shipping?.options.length ? (
          <div className="mt-4 flex flex-col gap-3">
            {shipping.options.map((option) => (
              <Choice
                key={option.id}
                name="shipping_option_id"
                value={option.id}
                checked={option.id === shipping.selected}
                disabled={shippingPending}
                onSelect={() => void runShipping(() => selectCheckoutShipping(option.id))}
                title={option.name}
                aside={option.amount === null ? undefined : money(option.amount)}
              />
            ))}
          </div>
        ) : (
          <Text className="mt-2 text-sm text-grey-50">
            {shippingPending
              ? t("checkout.shippingLoading")
              : shipping
                ? t("checkout.shippingNone")
                : t("checkout.shippingPending")}
          </Text>
        )}
      </fieldset>

      <fieldset className="rounded-xl border border-grey-20 bg-grey-5 p-4">
        <legend className="sr-only">{t("checkout.paymentMethod")}</legend>
        <Text className="text-sm font-semibold text-grey-90">{t("checkout.payment")}</Text>
        <Text className="mt-1 text-sm text-grey-60">
          {methods.length ? t("checkout.paymentIntro") : t("checkout.noPayment")}
        </Text>
        <div className="mt-4 flex flex-col gap-3">
          {methods.map((method) => (
            <Choice
              key={method}
              name="payment_method"
              value={method}
              checked={paymentMethod === method}
              onSelect={() => void selectPaymentMethod(method)}
              title={
                method === "cod"
                  ? t("checkout.cod")
                  : percent > 0
                    ? t("checkout.bankOff", { percent })
                    : t("checkout.bank")
              }
              body={method === "cod" ? t("checkout.codBody") : t("checkout.bankBody")}
            />
          ))}
        </div>
        {paymentMethod === "bank_transfer" ? (
          <div
            className="mt-4 rounded-lg border border-brand-100 bg-white p-3 text-sm text-grey-90"
            data-testid="bank-transfer-details"
          >
            <p className="font-semibold text-grey-90">{t("checkout.bankDetails")}</p>
            <BankTransferDetails className="mt-1" showIntro={false} />
            {promoPending && percent > 0 ? (
              <p className="mt-2 text-xs text-grey-50">{t("checkout.bankApplying", { percent })}</p>
            ) : null}
          </div>
        ) : null}
      </fieldset>

      <Button
        type="submit"
        size="large"
        isLoading={busy && !slow}
        // Stays locked after the slow warning: the order may already exist.
        disabled={busy || slow || !shipping?.selected || !paymentMethod}
        data-testid="submit-order-button"
      >
        {t("checkout.placeOrder")}
      </Button>
      <ErrorMessage
        error={
          [shippingError, promoError, slow ? t("checkout.slow") : submitError]
            .filter(Boolean)
            .join(" · ") || null
        }
        data-testid="checkout-error-message"
      />
      {slow ? (
        <Text className="mt-2 text-sm text-grey-70">
          <a
            href={localizedPath("/account/orders", locale)}
            className="text-brand-600 underline"
          >
            {t("checkout.checkOrders")}
          </a>
        </Text>
      ) : null}
    </form>
  )
}

function Choice({
  name,
  value,
  checked,
  disabled,
  onSelect,
  title,
  body,
  aside,
}: {
  name: string
  value: string
  checked: boolean
  disabled?: boolean
  onSelect: () => void
  title: string
  body?: string
  aside?: string
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3 ${
        checked ? "border-brand-600 ring-1 ring-brand-600" : "border-grey-20"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        className="mt-1 h-4 w-4"
        data-testid={`${name}-${value}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-grey-90" dir="auto">
          {title}
        </span>
        {body ? <span className="mt-0.5 block text-sm text-grey-60">{body}</span> : null}
      </span>
      {aside ? (
        <span className="text-sm font-semibold text-grey-90" dir="ltr">
          {aside}
        </span>
      ) : null}
    </label>
  )
}
