import { useT } from "@lib/i18n"
import repeat from "@lib/util/repeat"
import { HttpTypes } from "@medusajs/types"
import { Heading, Table } from "@modules/common/components/ui"

import Item from "@modules/cart/components/item"
import SkeletonLineItem from "@modules/skeletons/components/skeleton-line-item"

type ItemsTemplateProps = {
  cart?: HttpTypes.StoreCart
}

const ItemsTemplate = ({ cart }: ItemsTemplateProps) => {
  const t = useT()
  const items = cart?.items
  const sortedItems = items
    ? [...items].sort((a, b) => {
        return (a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1
      })
    : null

  return (
    <div>
      <div className="pb-3 flex items-center">
        <Heading className="text-[2rem] leading-[2.75rem]">{t("cart.title")}</Heading>
      </div>

      <div className="flex flex-col gap-4 small:hidden">
        {sortedItems
          ? sortedItems.map((item) => (
              <Item
                key={item.id}
                item={item}
                currencyCode={cart!.currency_code}
                layout="card"
              />
            ))
          : repeat(5).map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-lg bg-grey-10"
              />
            ))}
      </div>

      <div className="hidden small:block">
        <Table>
          <Table.Header className="border-t-0">
            <Table.Row className="text-ui-fg-subtle txt-medium-plus">
              <Table.HeaderCell className="!pl-0">{t("cart.col.item")}</Table.HeaderCell>
              <Table.HeaderCell></Table.HeaderCell>
              <Table.HeaderCell>{t("cart.quantity")}</Table.HeaderCell>
              <Table.HeaderCell>{t("cart.col.price")}</Table.HeaderCell>
              <Table.HeaderCell className="!pr-0 text-end">
                {t("cart.col.total")}
              </Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {sortedItems
              ? sortedItems.map((item) => (
                  <Item
                    key={item.id}
                    item={item}
                    currencyCode={cart!.currency_code}
                  />
                ))
              : repeat(5).map((i) => {
                  return <SkeletonLineItem key={i} />
                })}
          </Table.Body>
        </Table>
      </div>
    </div>
  )
}

export default ItemsTemplate
