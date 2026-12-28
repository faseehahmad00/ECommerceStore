import { withStore } from "../../../lib/store-context"
import { ArrowLeft } from "@medusajs/icons"
import { Button, Input, Label, Select, Text, toast, usePrompt } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  api,
  Card,
  ensureOrdersStyle,
  fmtDate,
  fmtMoney,
  paymentLabel,
  readError,
  StatusBadge,
  STATUS_ACTIONS,
  STATUS_LABEL,
  type OrderStatus,
} from "../../../lib/orders/shared"

type Item = {
  id: string
  title: string
  variant: string | null
  thumbnail: string | null
  quantity: number
  unit_price: number
  total: number
}

type Detail = {
  order: {
    id: string
    display_id: number
    created_at: string
    email: string | null
    customer_id: string | null
    payment_method: string
    notes: string | null
    totals: { items: number; shipping: number; discount: number; tax: number; total: number }
    items: Item[]
    address: {
      first_name?: string
      last_name?: string
      phone?: string
      address_1?: string
      address_2?: string
      city?: string
      province?: string
      postal_code?: string
    } | null
    shipping_method: string | null
    promo_codes: string[]
    history: { status: OrderStatus; at: string; by: string | null }[]
  }
  status: OrderStatus
  next_statuses: OrderStatus[]
  postex: {
    tracking_number: string
    tracking_url: string
    status: string | null
    active: boolean
    assigned_at: string
  } | null
  courier: {
    name: string
    tracking_number: string
    tracking_url: string | null
    added_at: string | null
  } | null
}

type CourierForm = { name: string; tracking_number: string; tracking_url: string }

type PickupAddress = { addressCode: string; address?: string; cityName?: string }

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="txt-compact-small text-ui-fg-subtle">{label}</span>
      <span className="txt-compact-small text-ui-fg-base text-right">{children}</span>
    </div>
  )
}

const ShopOrderDetailPage = () => {
  ensureOrdersStyle()
  const { id = "" } = useParams()
  const prompt = usePrompt()
  const [data, setData] = useState<Detail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [pickups, setPickups] = useState<PickupAddress[] | null>(null)
  const [pickup, setPickup] = useState("")
  const [courierForm, setCourierForm] = useState<CourierForm>({ name: "", tracking_number: "", tracking_url: "" })
  const [editingCourier, setEditingCourier] = useState(false)

  const load = useCallback(async () => {
    try {
      setData(await api<Detail>(`/admin/shop-orders/${id}`))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the order")
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const loadPickups = useCallback(async () => {
    try {
      const body = await api<{ pickup_addresses?: PickupAddress[] }>(`/admin/postex/orders/${id}`)
      const list = body.pickup_addresses || []
      setPickups(list)
      if (list.length === 1) setPickup(list[0].addressCode)
    } catch {
      setPickups([])
    }
  }, [id])

  useEffect(() => {
    if (data && !data.postex?.active && data.status === "new") void loadPickups()
  }, [data, loadPickups])

  const setStatus = async (next: Exclude<OrderStatus, "new">) => {
    const action = STATUS_ACTIONS[next]
    const ok = await prompt({
      title: `${action.label}?`,
      description: action.confirm,
      confirmText: action.label,
      cancelText: "Go back",
      variant: next === "cancelled" ? "danger" : "confirmation",
    })
    if (!ok) return
    setBusy(next)
    try {
      const result = await api<{ status: OrderStatus; warnings: string[] }>(
        `/admin/shop-orders/${id}/status`,
        { method: "POST", body: JSON.stringify({ status: next }) }
      )
      toast.success(`Order marked ${STATUS_LABEL[result.status].toLowerCase()}`)
      result.warnings?.forEach((w) => toast.warning(w, { duration: 10000 }))
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update the order")
    } finally {
      setBusy(null)
    }
  }

  const bookPostex = async () => {
    if (pickups && pickups.length > 1 && !pickup) {
      toast.error("Choose a pickup address first")
      return
    }
    const ok = await prompt({
      title: "Book with PostEx?",
      description:
        "Creates a PostEx COD booking and marks the order shipped. The customer gets a shipped email with the tracking number.",
      confirmText: "Book and ship",
      cancelText: "Go back",
    })
    if (!ok) return
    setBusy("postex")
    try {
      const result = await api<{ warning?: string | null }>(`/admin/postex/orders/${id}/assign`, {
        method: "POST",
        body: JSON.stringify(pickup ? { pickup_address_code: pickup } : {}),
      })
      toast.success("Booked with PostEx and marked shipped")
      if (result.warning) toast.warning(result.warning, { duration: 10000 })
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "PostEx booking failed")
    } finally {
      setBusy(null)
    }
  }

  const saveCourier = async () => {
    if (!courierForm.name.trim() || !courierForm.tracking_number.trim()) {
      toast.error("Enter the courier name and tracking ID")
      return
    }
    const willShip = data?.status === "new"
    if (willShip) {
      const ok = await prompt({
        title: `Ship with ${courierForm.name.trim()}?`,
        description:
          "Saves the courier and tracking, marks the order shipped and emails the customer the tracking details.",
        confirmText: "Save and ship",
        cancelText: "Go back",
      })
      if (!ok) return
    }
    setBusy("courier")
    try {
      await api(`/admin/shop-orders/${id}/courier`, {
        method: "POST",
        body: JSON.stringify(courierForm),
      })
      toast.success(willShip ? "Courier saved and order marked shipped" : "Courier details saved")
      setEditingCourier(false)
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the courier")
    } finally {
      setBusy(null)
    }
  }

  const airwayBill = async () => {
    setBusy("awb")
    try {
      const response = await fetch(`/admin/postex/orders/${id}/airway-bill`, { credentials: "include" })
      if (!response.ok) throw new Error(await readError(response))
      const url = URL.createObjectURL(await response.blob())
      window.open(url, "_blank", "noopener,noreferrer")
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not open the airway bill")
    } finally {
      setBusy(null)
    }
  }

  if (error) {
    return (
      <Card>
        <div className="px-6 py-10 text-center">
          <Text className="text-ui-fg-error">{error}</Text>
          <Link to="/shop-orders" className="mt-3 inline-block txt-compact-small text-ui-fg-interactive">
            Back to orders
          </Link>
        </div>
      </Card>
    )
  }
  if (!data) {
    return (
      <Card>
        <div className="px-6 py-10 text-center text-ui-fg-subtle txt-compact-small">Loading order…</div>
      </Card>
    )
  }

  const { order, status, next_statuses: nextStatuses, postex, courier } = data
  const a = order.address
  const name = [a?.first_name, a?.last_name].filter(Boolean).join(" ") || "Guest"
  const phone = a?.phone || ""

  const actionButtons = nextStatuses.map((next) => {
    const action = STATUS_ACTIONS[next as Exclude<OrderStatus, "new">]
    return (
      <Button
        key={next}
        size="small"
        variant={action.variant}
        isLoading={busy === next}
        disabled={Boolean(busy)}
        onClick={() => void setStatus(next as Exclude<OrderStatus, "new">)}
        className="flex-1 sm:flex-none"
      >
        {action.label}
      </Button>
    )
  })

  return (
    <div className="flex flex-col gap-y-3 pb-24 sm:pb-0">
      <Card>
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <Link to="/shop-orders" className="inline-flex items-center gap-1 txt-compact-small text-ui-fg-subtle hover:text-ui-fg-base">
              <ArrowLeft /> Orders
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="h1-core text-ui-fg-base">Order #{order.display_id}</h1>
              <StatusBadge status={status} />
            </div>
            <Text size="small" className="text-ui-fg-subtle">
              {fmtDate(order.created_at)} · {paymentLabel(order.payment_method)} · {fmtMoney(order.totals.total)}
            </Text>
          </div>
          {actionButtons.length ? <div className="hidden gap-2 sm:flex">{actionButtons}</div> : null}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="flex flex-col gap-3 lg:col-span-2">
          <Card title={`Items (${order.items.reduce((n, i) => n + i.quantity, 0)})`}>
            <ul className="divide-y divide-ui-border-base">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-4 py-3 sm:px-6">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-ui-border-base bg-ui-bg-subtle">
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt=""
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none"
                        }}
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="txt-compact-small-plus text-ui-fg-base truncate">{item.title}</div>
                    {item.variant ? (
                      <div className="txt-compact-xsmall text-ui-fg-subtle truncate">{item.variant}</div>
                    ) : null}
                    <div className="txt-compact-xsmall text-ui-fg-muted">
                      {item.quantity} × {fmtMoney(item.unit_price)}
                    </div>
                  </div>
                  <div className="txt-compact-small-plus text-ui-fg-base whitespace-nowrap">{fmtMoney(item.quantity * item.unit_price)}</div>
                </li>
              ))}
            </ul>
            <div className="border-t border-ui-border-base px-4 py-3 sm:px-6">
              <Row label="Items">{fmtMoney(order.totals.items)}</Row>
              {order.totals.discount ? (
                <Row label={`Discount${order.promo_codes.length ? ` (${order.promo_codes.join(", ")})` : ""}`}>
                  −{fmtMoney(order.totals.discount)}
                </Row>
              ) : null}
              <Row label={`Delivery${order.shipping_method ? ` · ${order.shipping_method}` : ""}`}>
                {order.totals.shipping ? fmtMoney(order.totals.shipping) : "Free"}
              </Row>
              {order.totals.tax ? <Row label="Tax">{fmtMoney(order.totals.tax)}</Row> : null}
              <div className="mt-1 flex items-center justify-between border-t border-dashed border-ui-border-base pt-2">
                <span className="txt-compact-small-plus text-ui-fg-base">
                  {order.payment_method === "cod" ? "To collect on delivery" : "Total"}
                </span>
                <span className="txt-compact-medium-plus text-ui-fg-base">{fmtMoney(order.totals.total)}</span>
              </div>
            </div>
          </Card>

          <Card title="History">
            <ol className="px-4 py-3 sm:px-6">
              <li className="flex items-center justify-between gap-3 py-1.5">
                <StatusBadge status="new" />
                <span className="txt-compact-small text-ui-fg-subtle">Placed {fmtDate(order.created_at)}</span>
              </li>
              {order.history.map((h, i) => (
                <li key={`${h.at}-${i}`} className="flex items-center justify-between gap-3 py-1.5">
                  <StatusBadge status={h.status} />
                  <span className="txt-compact-small text-ui-fg-subtle">
                    {fmtDate(h.at)}
                    {h.by === "postex" ? " · by PostEx" : ""}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="order-first flex flex-col gap-3 lg:order-none">
          <Card title="Customer">
            <div className="px-4 py-3 sm:px-6 txt-compact-small">
              <div className="txt-compact-small-plus text-ui-fg-base">{name}</div>
              {phone ? (
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                  <a href={`tel:${phone}`} className="text-ui-fg-interactive">{phone}</a>
                  <a
                    href={`https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "92")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ui-fg-interactive"
                  >
                    WhatsApp
                  </a>
                </div>
              ) : null}
              {order.email ? (
                <a href={`mailto:${order.email}`} className="mt-1 block text-ui-fg-interactive break-all">
                  {order.email}
                </a>
              ) : null}
              {a ? (
                <div className="mt-3 text-ui-fg-subtle">
                  {[a.address_1, a.address_2].filter(Boolean).join(", ")}
                  <br />
                  {[a.city, a.province, a.postal_code].filter(Boolean).join(", ")}
                </div>
              ) : null}
              {order.notes ? (
                <div className="mt-3 rounded-md bg-ui-bg-subtle px-3 py-2 text-ui-fg-base">
                  <span className="text-ui-fg-subtle">Note: </span>
                  {order.notes}
                </div>
              ) : null}
            </div>
          </Card>

          <Card title="PostEx">
            <div className="px-4 py-3 sm:px-6 txt-compact-small">
              {postex?.active ? (
                <>
                  <Row label="Tracking">
                    <a href={postex.tracking_url} target="_blank" rel="noreferrer" className="text-ui-fg-interactive">
                      {postex.tracking_number}
                    </a>
                  </Row>
                  <Row label="Courier status">{postex.status || "Booked"}</Row>
                  <Row label="Booked">{fmtDate(postex.assigned_at)}</Row>
                  <Button
                    size="small"
                    variant="secondary"
                    className="mt-2 w-full"
                    isLoading={busy === "awb"}
                    onClick={() => void airwayBill()}
                  >
                    Print airway bill
                  </Button>
                </>
              ) : status === "new" ? (
                <>
                  <Text size="small" className="text-ui-fg-subtle">
                    Book a COD pickup. The order is marked shipped straight away.
                  </Text>
                  {pickups && pickups.length > 1 ? (
                    <div className="mt-2">
                      <Select size="small" value={pickup} onValueChange={setPickup}>
                        <Select.Trigger><Select.Value placeholder="Pickup address" /></Select.Trigger>
                        <Select.Content>
                          {pickups.map((p) => (
                            <Select.Item key={p.addressCode} value={p.addressCode}>
                              {[p.cityName, p.address].filter(Boolean).join(" · ") || p.addressCode}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </div>
                  ) : null}
                  <Button
                    size="small"
                    className="mt-2 w-full"
                    isLoading={busy === "postex"}
                    disabled={Boolean(busy)}
                    onClick={() => void bookPostex()}
                  >
                    Book with PostEx
                  </Button>
                </>
              ) : (
                <Text size="small" className="text-ui-fg-subtle">
                  {postex ? `Booking ${postex.tracking_number} was cancelled.` : "Not booked with PostEx."}
                </Text>
              )}
            </div>
          </Card>

          {!postex?.active && status !== "cancelled" ? (
            <Card title="Other courier">
              <div className="px-4 py-3 sm:px-6 txt-compact-small">
                {courier && !editingCourier ? (
                  <>
                    <Row label="Courier">{courier.name}</Row>
                    <Row label="Tracking ID">
                      {courier.tracking_url ? (
                        <a href={courier.tracking_url} target="_blank" rel="noreferrer" className="text-ui-fg-interactive">
                          {courier.tracking_number}
                        </a>
                      ) : (
                        courier.tracking_number
                      )}
                    </Row>
                    {courier.added_at ? <Row label="Added">{fmtDate(courier.added_at)}</Row> : null}
                    <Button
                      size="small"
                      variant="secondary"
                      className="mt-2 w-full"
                      onClick={() => {
                        setCourierForm({
                          name: courier.name,
                          tracking_number: courier.tracking_number,
                          tracking_url: courier.tracking_url || "",
                        })
                        setEditingCourier(true)
                      }}
                    >
                      Edit courier details
                    </Button>
                  </>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Text size="small" className="text-ui-fg-subtle">
                      {status === "new"
                        ? "Sent with another courier? Add its details. The order is marked shipped and the customer sees the tracking."
                        : "Add the courier's details so the customer can see the tracking."}
                    </Text>
                    <div className="flex flex-col gap-1">
                      <Label size="small" htmlFor="courier-name">Courier name</Label>
                      <Input
                        id="courier-name"
                        size="small"
                        placeholder="e.g. TCS, Leopards, M&P"
                        value={courierForm.name}
                        onChange={(e) => setCourierForm({ ...courierForm, name: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label size="small" htmlFor="courier-tracking">Tracking ID</Label>
                      <Input
                        id="courier-tracking"
                        size="small"
                        value={courierForm.tracking_number}
                        onChange={(e) => setCourierForm({ ...courierForm, tracking_number: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label size="small" htmlFor="courier-url">Tracking link (optional)</Label>
                      <Input
                        id="courier-url"
                        size="small"
                        type="url"
                        placeholder="https://"
                        value={courierForm.tracking_url}
                        onChange={(e) => setCourierForm({ ...courierForm, tracking_url: e.target.value })}
                      />
                    </div>
                    <div className="mt-1 flex gap-2">
                      {courier ? (
                        <Button size="small" variant="secondary" className="flex-1" onClick={() => setEditingCourier(false)}>
                          Cancel
                        </Button>
                      ) : null}
                      <Button
                        size="small"
                        className="flex-1"
                        isLoading={busy === "courier"}
                        disabled={Boolean(busy)}
                        onClick={() => void saveCourier()}
                      >
                        {status === "new" ? "Save and mark shipped" : "Save courier details"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      {actionButtons.length ? (
        <div className="fixed inset-x-0 bottom-0 z-10 flex gap-2 border-t border-ui-border-base bg-ui-bg-base px-4 py-3 shadow-elevation-flyout sm:hidden">
          {actionButtons}
        </div>
      ) : null}
    </div>
  )
}

const Page = withStore(ShopOrderDetailPage)

export default Page
