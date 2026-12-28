import { storeTimezone } from "../store-context"
import type { ReactNode } from "react"

export type OrderStatus = "new" | "shipped" | "delivered" | "cancelled"

export const STATUS_ORDER: OrderStatus[] = ["new", "shipped", "delivered", "cancelled"]

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
}

/** What the amount in each status means for the shop. */
export const STATUS_AMOUNT_LABEL: Record<OrderStatus, string> = {
  new: "To dispatch",
  shipped: "In transit",
  delivered: "Delivered",
  cancelled: "Lost",
}

/** Status actions, with the confirmation shown before each. */
export const STATUS_ACTIONS: Record<
  Exclude<OrderStatus, "new">,
  { label: string; confirm: string; variant: "primary" | "secondary" | "danger" }
> = {
  shipped: {
    label: "Mark shipped",
    confirm: "The customer gets a shipped email (with PostEx tracking if booked).",
    variant: "primary",
  },
  delivered: {
    label: "Mark delivered",
    confirm: "Use this once the customer has received the parcel and paid.",
    variant: "primary",
  },
  cancelled: {
    label: "Cancel order",
    confirm: "Any PostEx booking is cancelled too. If the order hasn't shipped, stock goes back and the customer gets a cancellation email. This cannot be undone.",
    variant: "danger",
  },
}

/** Statuses each status may move to (same rules as the backend). */
export const NEXT_STATUSES: Record<OrderStatus, Exclude<OrderStatus, "new">[]> = {
  new: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
}

export const PAYMENT_LABEL: Record<string, string> = {
  cod: "Cash on delivery",
  bank_transfer: "Bank transfer",
}

export { fmtMoney } from "../store-context"

export function fmtDate(value: string | Date, withTime = true) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: storeTimezone(),
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: true } : {}),
  }).format(new Date(value))
}

export function paymentLabel(method: string) {
  return PAYMENT_LABEL[method] || method.replace(/_/g, " ")
}

export async function readError(response: Response) {
  try {
    const body = await response.json()
    return body?.message || `Request failed (${response.status})`
  } catch {
    return `Request failed (${response.status})`
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: "include",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  })
  if (!response.ok) {
    throw new Error(await readError(response))
  }
  return response.json() as Promise<T>
}

const STYLE_ID = "store-orders-style"

/**
 * Status colours (light and dark), and hiding the stock Orders menu item:
 * the simplified Orders page replaces it.
 */
export function ensureOrdersStyle() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) {
    return
  }
  const style = document.createElement("style")
  style.id = STYLE_ID
  style.textContent = `
    .store-status { display:inline-flex; align-items:center; gap:6px; border-radius:999px;
      padding:2px 10px 2px 8px; font-size:12px; font-weight:500; line-height:20px;
      border:1px solid transparent; white-space:nowrap; }
    .store-status::before { content:""; width:8px; height:8px; border-radius:999px; background:currentColor; }
    .store-status-new { background:#f3e8ff; color:#7e22ce; border-color:#e9d5ff; }
    .store-status-shipped { background:#fef9c3; color:#854d0e; border-color:#fde68a; }
    .store-status-delivered { background:#dcfce7; color:#15803d; border-color:#bbf7d0; }
    .store-status-cancelled { background:#fee2e2; color:#b91c1c; border-color:#fecaca; }
    .dark .store-status-new { background:rgba(168,85,247,.16); color:#d8b4fe; border-color:rgba(168,85,247,.35); }
    .dark .store-status-shipped { background:rgba(234,179,8,.16); color:#fde047; border-color:rgba(234,179,8,.35); }
    .dark .store-status-delivered { background:rgba(34,197,94,.16); color:#86efac; border-color:rgba(34,197,94,.35); }
    .dark .store-status-cancelled { background:rgba(239,68,68,.16); color:#fca5a5; border-color:rgba(239,68,68,.35); }
    .store-accent-new { border-top:3px solid #a855f7 !important; }
    .store-accent-shipped { border-top:3px solid #eab308 !important; }
    .store-accent-delivered { border-top:3px solid #22c55e !important; }
    .store-accent-cancelled { border-top:3px solid #ef4444 !important; }
    a[href$="/app/orders"]:not([data-store-keep]) { display:none !important; }
  `
  document.head.appendChild(style)
}

ensureOrdersStyle()

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`store-status store-status-${status}`}>{STATUS_LABEL[status]}</span>
}

export function Card({
  title,
  action,
  children,
  className = "",
}: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={`bg-ui-bg-base shadow-elevation-card-rest rounded-lg overflow-hidden ${className}`}
    >
      {title ? (
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 border-b border-ui-border-base">
          <h2 className="txt-compact-medium-plus text-ui-fg-base">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  )
}
