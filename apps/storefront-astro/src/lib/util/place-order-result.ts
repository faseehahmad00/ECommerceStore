export type PlaceOrderSuccess = {
  orderId: string
  token: string
  countryCode: string
}

export type CheckoutState =
  | null
  | PlaceOrderSuccess
  | { error: string }

export function isPlaceOrderSuccess(
  value: unknown
): value is PlaceOrderSuccess {
  return (
    !!value &&
    typeof value === "object" &&
    "orderId" in value &&
    "token" in value &&
    "countryCode" in value
  )
}
