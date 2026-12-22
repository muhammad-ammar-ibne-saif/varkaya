"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAction } from "@/components/toast";
import { Badge, Button, Card, Input, Load, Page, Select, Thumb } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDateTime, money } from "@/lib/format";
import { ORDER_STATUSES, orderStatus, paymentMethod } from "@/lib/orders";
import { useLoad } from "@/lib/use-load";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  shippingAddress: Partial<Record<"fullName" | "address" | "city" | "province" | "postalCode" | "phone", string>>;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: string;
  shippingCost: string;
  discount: string;
  total: string;
  advanceDue: string | null;
  trackingNumber: string | null;
  notes: string | null;
  createdAt: string;
  items: { id: string; name: string; productId: string; quantity: number; price: string; size: string | null; color: string | null; customSize: string | null; product: { images: { url: string }[] } | null }[];
}

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const state = useLoad<Order>(`/api/admin/orders/${encodeURIComponent(id)}`);
  return (
    <Page wide title={state.data ? `Order ${state.data.orderNumber}` : "Order"} subtitle={state.data && formatDateTime(state.data.createdAt)} actions={<Link href="/orders" className="text-sm text-varkaya-primary hover:underline inline-flex items-center gap-1.5 py-2"><ArrowLeft size={14} />All orders</Link>}>
      <Load state={state}>{(order) => <Details order={order} reload={state.reload} />}</Load>
    </Page>
  );
}

function Details({ order, reload }: { order: Order; reload: () => Promise<void> }) {
  const { busy, run } = useAction();
  const [status, setStatus] = useState(order.status);
  const [tracking, setTracking] = useState(order.trackingNumber ?? "");
  useEffect(() => { setStatus(order.status); setTracking(order.trackingNumber ?? ""); }, [order]);

  const current = orderStatus(order.status);
  const address = order.shippingAddress ?? {};
  const phone = order.customerPhone || address.phone;
  const advance = Number(order.advanceDue ?? 0);

  async function saveStatus() {
    if (status === "cancelled" && order.status !== "cancelled" && !confirm("Cancel this order? The pieces go back into stock and the customer gets an email.")) return;
    await run(() => api(`/api/admin/orders/${order.id}/status`, { method: "PUT", body: { status, trackingNumber: tracking.trim() } }), "Order updated");
    await reload();
  }

  async function savePayment(paymentStatus: string, question: string) {
    if (!confirm(question)) return;
    await run(() => api(`/api/admin/orders/${order.id}/payment`, { method: "PUT", body: { paymentStatus } }), "Payment updated");
    await reload();
  }

  return (
    <div className="grid lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2 space-y-5">
        <Card title="Items">
          <ul className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <li key={item.id} className="py-3 flex gap-3 text-sm">
                <Thumb url={item.product?.images[0]?.url} className="w-14 h-16" />
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${item.productId}`} className="font-medium hover:text-varkaya-primary">{item.name}</Link>
                  <div className="text-gray-600">{[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(", ")}</div>
                  {item.customSize && <div className="mt-1 p-2 bg-yellow-50 text-xs"><strong>Make to measure:</strong> {item.customSize}</div>}
                </div>
                <div className="text-right whitespace-nowrap">{item.quantity} × {money(item.price)}</div>
              </li>
            ))}
          </ul>
          <dl className="border-t border-gray-200 pt-3 text-sm space-y-1.5">
            <Row label="Subtotal" value={money(order.subtotal)} />
            {Number(order.discount) > 0 && <Row label="Discount" value={`−${money(order.discount)}`} />}
            <Row label="Delivery" value={Number(order.shippingCost) > 0 ? money(order.shippingCost) : "Free"} />
            <Row label="Total" value={money(order.total)} strong />
            {advance > 0 && <Row label="Advance needed for made-to-measure pieces" value={money(advance)} strong />}
          </dl>
        </Card>
        {order.notes && <Card title="Note from the customer"><p className="text-sm whitespace-pre-line break-words">{order.notes}</p></Card>}
      </div>

      <div className="space-y-5">
        <Card title="Status" actions={<Badge color={current.color}>{current.label}</Badge>}>
          <div className="space-y-4">
            <Select label="Change status" value={status} onChange={(e) => setStatus(e.target.value)}>{ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select>
            <Input label="Courier tracking number" maxLength={100} value={tracking} onChange={(e) => setTracking(e.target.value)} />
            <Button className="w-full" disabled={busy || (status === order.status && tracking.trim() === (order.trackingNumber ?? ""))} onClick={saveStatus}>{busy ? "Saving…" : "Save"}</Button>
            <p className="text-xs text-gray-500">The customer gets an email when the status changes.</p>
          </div>
        </Card>
        <Card title="Payment" actions={<Badge color={order.paymentStatus === "paid" ? "green" : order.paymentStatus === "refunded" ? "gray" : "yellow"}>{order.paymentStatus === "paid" ? "Received" : order.paymentStatus === "refunded" ? "Refunded" : "Not received"}</Badge>}>
          <p className="text-sm mb-4">{paymentMethod(order.paymentMethod)}</p>
          {order.paymentStatus !== "paid" ? <Button className="w-full" disabled={busy} onClick={() => savePayment("paid", "Mark the payment as received? Please check your account first.")}>Mark as received</Button>
            : <Button variant="secondary" className="w-full" disabled={busy} onClick={() => savePayment("refunded", "Mark as refunded? This only updates the record. Send the money yourself.")}>Mark as refunded</Button>}
        </Card>
        <Card title="Customer">
          <div className="text-sm space-y-3">
            <p><strong className="font-medium">{order.customerName}</strong><br /><a href={`mailto:${order.customerEmail}`} className="text-varkaya-primary hover:underline break-all">{order.customerEmail}</a>{phone && <><br /><a href={`tel:${phone}`} className="text-varkaya-primary hover:underline">{phone}</a></>}</p>
            <p className="border-t border-gray-100 pt-3">{[address.fullName, address.address, [address.city, address.postalCode].filter(Boolean).join(" "), address.province].filter(Boolean).map((line, i) => <span key={i} className="block">{line}</span>)}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div className={`flex justify-between gap-4 ${strong ? "font-semibold" : "text-gray-700"}`}><dt>{label}</dt><dd className="whitespace-nowrap">{value}</dd></div>;
}
