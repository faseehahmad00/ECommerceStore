import { retrieveCart } from "@lib/data/cart"
import { useServerData } from "@lib/hooks/use-server-data"
import type { HttpTypes } from "@medusajs/types"

import CartTemplate from "./index"

type CartAppProps = {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}

/** Cart page island: re-reads the cart after quantity changes and removals. */
export default function CartApp({ cart: initialCart, customer }: CartAppProps) {
  const [cart] = useServerData(initialCart, () => retrieveCart())
  return <CartTemplate cart={cart} customer={customer} />
}
