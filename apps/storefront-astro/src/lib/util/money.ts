import { storeLocale } from "../store-config/index.ts"

type ConvertToLocaleParams = {
  amount: number
  currency_code: string
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  locale?: string
}

/** A price the way the shop's country writes it. Whole amounts drop the zeros. */
export const convertToLocale = ({
  amount,
  currency_code,
  minimumFractionDigits,
  maximumFractionDigits,
  locale = storeLocale(),
}: ConvertToLocaleParams) => {
  if (!currency_code) {
    return amount.toString()
  }
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency_code,
    minimumFractionDigits,
    maximumFractionDigits,
    trailingZeroDisplay: "stripIfInteger",
  } as Intl.NumberFormatOptions).format(amount)
}
