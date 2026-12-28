import { useT } from "@lib/i18n"
import { storeSettings } from "@lib/store-config"
import { bankTransferDiscountPercent } from "@lib/util/bank-transfer"
import WhatsAppNumbersOr from "@modules/common/components/whatsapp-numbers-or"

type BankTransferDetailsProps = {
  className?: string
  showIntro?: boolean
}

/** Account to pay into: Store Front Assets -> Checkout. */
export default function BankTransferDetails({
  className,
  showIntro = true,
}: BankTransferDetailsProps) {
  const t = useT()
  const { checkout, contact } = storeSettings()
  const percent = bankTransferDiscountPercent()
  const rows = [
    { label: t("bankPromo.bank"), value: checkout.bank_name },
    { label: t("bankPromo.accountTitle"), value: checkout.account_title },
    { label: t("bankPromo.accountNumber"), value: checkout.account_number, mono: true },
    { label: t("bankPromo.iban"), value: checkout.iban, mono: true },
  ].filter((row) => row.value)

  return (
    <div className={className}>
      {showIntro && percent > 0 ? (
        <p className="text-sm leading-6 text-grey-70">{t("bankPromo.intro", { percent })}</p>
      ) : null}
      <dl
        className="mt-3 space-y-2 rounded-lg bg-brand-50 p-3 text-sm text-grey-90"
        data-testid="bank-account-details"
      >
        {rows.map((row) => (
          <div key={row.label} className="flex flex-wrap gap-x-2">
            <dt className="text-grey-70">{row.label}</dt>
            <dd
              dir={row.mono ? "ltr" : "auto"}
              className={row.mono ? "break-all font-mono font-bold tracking-wide" : "font-bold"}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
      {checkout.bank_instructions ? (
        <p className="mt-3 whitespace-pre-line text-sm text-grey-70" dir="auto">
          {checkout.bank_instructions}
        </p>
      ) : null}
      {contact.whatsapp.length ? (
        <p className="mt-3 text-xs text-grey-60">
          {t("bankPromo.screenshots")} <WhatsAppNumbersOr />
        </p>
      ) : null}
    </div>
  )
}
