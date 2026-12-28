import { useT } from "@lib/i18n"
import { Container, Heading, Text } from "@modules/common/components/ui"

import { getPaymentInfo, isManual, isStripeLike } from "@lib/constants"
import { storeLocale, storeSettings } from "@lib/store-config"
import BankTransferDetails from "@modules/common/components/bank-transfer-details"
import Divider from "@modules/common/components/divider"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"

type PaymentDetailsProps = {
  order: HttpTypes.StoreOrder
  revealPersonal?: boolean
}

const PaymentDetails = ({
  order,
  revealPersonal = false,
}: PaymentDetailsProps) => {
  const t = useT()
  const payment = order.payment_collections?.[0]?.payments?.[0]
  const isBankTransfer =
    order.metadata?.payment_method === "bank_transfer"
  const methodTitle = isBankTransfer
    ? t("payment.bank")
    : getPaymentInfo(payment?.provider_id)?.title || payment?.provider_id

  return (
    <div>
      <Heading level="h2" className="flex flex-row text-3xl-regular my-6">
        {t("payment.title")}
      </Heading>
      <div>
        {payment && (
          <div className="flex items-start gap-x-1 w-full">
            <div className="flex flex-col w-1/3">
              <Text className="txt-medium-plus text-ui-fg-base mb-1">
                {t("payment.method")}
              </Text>
              <Text
                className="txt-medium text-ui-fg-subtle"
                data-testid="payment-method"
              >
                {revealPersonal ? methodTitle : t("payment.hidden")}
              </Text>
            </div>
            <div className="flex flex-col w-2/3">
              <Text className="txt-medium-plus text-ui-fg-base mb-1">
                {t("payment.details")}
              </Text>
              <div className="flex gap-2 txt-medium text-ui-fg-subtle items-center">
                {revealPersonal && !isBankTransfer && (
                  <Container className="flex items-center h-7 w-fit p-2 bg-ui-button-neutral-hover">
                    {getPaymentInfo(payment.provider_id)?.icon}
                  </Container>
                )}
                <Text data-testid="payment-amount">
                  {!revealPersonal
                    ? t("payment.detailsHidden")
                    : isBankTransfer
                      ? t("payment.prepaid", {
                          amount: convertToLocale({
                            amount: payment.amount,
                            currency_code: order.currency_code,
                          }),
                        })
                      : isManual(payment.provider_id)
                        ? t("payment.payOnDelivery", {
                            amount: convertToLocale({
                              amount: payment.amount,
                              currency_code: order.currency_code,
                            }),
                          })
                        : isStripeLike(payment.provider_id) &&
                            payment.data?.card_last4
                          ? `**** **** **** ${payment.data.card_last4}`
                          : t("payment.paidAt", {
                              amount: convertToLocale({
                                amount: payment.amount,
                                currency_code: order.currency_code,
                              }),
                              date: new Date(
                                payment.created_at ?? ""
                              ).toLocaleString(storeLocale(), {
                                timeZone: storeSettings().locale.timezone,
                              }),
                            })}
                </Text>
              </div>
              {revealPersonal && isBankTransfer ? (
                <BankTransferDetails showIntro={false} />
              ) : null}
            </div>
          </div>
        )}
      </div>

      <Divider className="mt-8" />
    </div>
  )
}

export default PaymentDetails
