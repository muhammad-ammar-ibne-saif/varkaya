"use client";

import { useState } from "react";
import { AuthCard, FormError } from "@/components/auth-card";
import { Field } from "@/components/field";
import { OrderStatus, paymentText } from "@/components/order-status";
import { OrderTimeline } from "@/components/order-timeline";
import { errorMessage, request } from "@/lib/client-api";
import { formatDate, formatPrice } from "@/lib/format";

interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  trackingNumber: string | null;
  total: string;
  createdAt: string;
  items: { name: string; quantity: number; size: string | null; color: string | null }[];
}

export function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);
    try {
      setOrder(await request<TrackedOrder>("/api/checkout/track", { method: "POST", body: { orderNumber, email } }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Track your order" subtitle="You find the order number in your confirmation email">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Order number" required maxLength={40} placeholder="VK-…" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
        <Field label="Email used for the order" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <FormError message={error} />
        <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? "Searching…" : "Show order"}</button>
      </form>
      {order && (
        <div role="status" className="mt-8 bg-white border border-gray-100 p-5 text-sm space-y-3">
          <div className="flex justify-between items-center gap-3"><strong className="font-mono">{order.orderNumber}</strong><OrderStatus status={order.status} /></div>
          <OrderTimeline status={order.status} />
          <p className="text-varkaya-text-light">Ordered on {formatDate(order.createdAt)}</p>
          {order.trackingNumber && <p>Courier tracking number: <strong className="font-mono">{order.trackingNumber}</strong></p>}
          <ul className="border-t border-gray-100 pt-3 space-y-1">{order.items.map((i, n) => <li key={n}>{i.quantity} × {i.name}{(i.size || i.color) && ` (${[i.size, i.color].filter(Boolean).join(", ")})`}</li>)}</ul>
          <p className="border-t border-gray-100 pt-3 flex justify-between gap-3"><span>{paymentText(order.paymentMethod, order.paymentStatus)}</span><strong>{formatPrice(order.total)}</strong></p>
        </div>
      )}
    </AuthCard>
  );
}
