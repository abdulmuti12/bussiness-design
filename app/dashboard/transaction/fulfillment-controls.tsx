import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type OrderFulfillment = {
  checkout_managed?: number | boolean | string
  can_cancel?: number | boolean | string
  payment_due_at?: string | null
  tracking_number?: string | null
  tracking_courier?: string | null
  shipping_courier?: string | null
  shipped_at?: string | null
  delivered_at?: string | null
  refunded_at?: string | null
  status: string
  payment_status: string
}

export type FulfillmentAction = "ship" | "deliver" | "cancel" | "refund"

const flagEnabled = (flag: number | boolean | string | undefined) => flag === true || flag === 1 || flag === "1"
const formatDate = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta",
}).format

export function FulfillmentControls({ order, busy, onAction }: {
  order: OrderFulfillment
  busy: boolean
  onAction: (action: FulfillmentAction, body?: Record<string, string | boolean>) => void
}) {
  const [returned, setReturned] = useState(false)
  const paid = order.payment_status === "paid" || order.payment_status === "paid-manual"
  const preparing = paid && order.status === "processed"
  const inTransit = paid && order.status === "shipped"
  const canRefund = paid && ["processed", "shipped", "delivered", "completed"].includes(order.status)
  if (!flagEnabled(order.checkout_managed)) return null

  return (
    <section className="space-y-3 rounded-lg bg-slate-50 p-4" aria-label="Pengiriman dan pembatalan">
      {order.payment_due_at && order.payment_status === "waiting-payment" && (
        <p className="text-sm">Batas pembayaran {formatDate(new Date(order.payment_due_at))} WIB</p>
      )}
      {order.tracking_number && <p className="text-sm">Resi {order.tracking_courier} · <strong>{order.tracking_number}</strong></p>}
      {order.shipped_at && <p className="text-sm">Dikirim {formatDate(new Date(order.shipped_at))} WIB</p>}
      {order.delivered_at && <p className="text-sm">Diterima {formatDate(new Date(order.delivered_at))} WIB</p>}
      {order.refunded_at && <p className="text-sm">Refund dicatat {formatDate(new Date(order.refunded_at))} WIB</p>}
      {flagEnabled(order.can_cancel) && (
        <Button variant="outline" type="button" disabled={busy} onClick={() => {
          if (window.confirm("Batalkan pesanan dan kembalikan stok?")) onAction("cancel")
        }}>Batalkan pesanan</Button>
      )}
      {preparing && <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        onAction("ship", {
          tracking_courier: String(data.get("courier") ?? ""),
          tracking_number: String(data.get("tracking") ?? ""),
        })
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Kurir
            <Input name="courier" defaultValue={order.shipping_courier ?? ""} required maxLength={100} />
          </label>
          <label className="grid gap-1 text-sm">
            Nomor resi
            <Input name="tracking" required maxLength={100} />
          </label>
        </div>
        <Button type="submit" disabled={busy}>Simpan resi dan tandai dikirim</Button>
      </form>}
      {inTransit && <Button type="button" disabled={busy} onClick={() => onAction("deliver")}>Tandai diterima</Button>}
      {canRefund && <div className="space-y-2">
        {!preparing && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={returned} disabled={busy} onChange={event => setReturned(event.target.checked)} />
          Barang fisik sudah diterima kembali
        </label>}
        <Button variant="outline" type="button" disabled={busy} onClick={() => {
          if (window.confirm("Dana sudah dikembalikan kepada pelanggan?")) {
            onAction("refund", { return_received: returned })
          }
        }}>Catat refund manual</Button>
      </div>}
    </section>
  )
}
