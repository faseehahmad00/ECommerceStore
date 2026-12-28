"use client"

import { loadStripe, Stripe } from "@stripe/stripe-js"
import React from "react"
import StripeWrapper from "./stripe-wrapper"
import { HttpTypes } from "@medusajs/types"
import {
  getMedusaPaymentsAccount,
  isMedusaPayments,
  isStripeLike,
} from "@lib/constants"

type PaymentWrapperProps = {
  cart: HttpTypes.StoreCart
  children: React.ReactNode
}

const stripeKey = import.meta.env.PUBLIC_STRIPE_KEY
const medusaPaymentsKey =
  import.meta.env.PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY

// loadStripe should only be called once per configuration, so we cache the promises.
const stripePromises = new Map<string, Promise<Stripe | null>>()

const getStripePromise = (key: string, stripeAccount?: string) => {
  const cacheKey = `${key}:${stripeAccount ?? ""}`
  if (!stripePromises.has(cacheKey)) {
    stripePromises.set(
      cacheKey,
      loadStripe(key, stripeAccount ? { stripeAccount } : undefined)
    )
  }
  return stripePromises.get(cacheKey)!
}

const PaymentWrapper: React.FC<PaymentWrapperProps> = ({ cart, children }) => {
  const paymentSession = cart.payment_collection?.payment_sessions?.find(
    (s) => s.status === "pending"
  )

  // COD / system default never needs Stripe.js — skip loadStripe entirely (NEW-8).
  if (
    paymentSession?.provider_id?.startsWith("pp_system_default") ||
    (!paymentSession &&
      !cart.payment_collection?.payment_sessions?.some((s) =>
        isStripeLike(s.provider_id)
      ))
  ) {
    return <div>{children}</div>
  }

  if (paymentSession && isStripeLike(paymentSession.provider_id)) {
    // Medusa Payments creates the payment on the account's Stripe connected account,
    // so Stripe.js needs to be initialized for that account.
    const key = isMedusaPayments(paymentSession.provider_id)
      ? medusaPaymentsKey
      : stripeKey
    const stripePromise = key
      ? getStripePromise(key, getMedusaPaymentsAccount(paymentSession))
      : null

    return (
      <StripeWrapper
        paymentSession={paymentSession}
        stripeKey={key}
        stripePromise={stripePromise}
      >
        {children}
      </StripeWrapper>
    )
  }

  return <div>{children}</div>
}

export default PaymentWrapper
