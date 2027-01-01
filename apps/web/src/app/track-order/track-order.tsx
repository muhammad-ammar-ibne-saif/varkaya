"use client";

import Link from "next/link";
import { useState } from "react";
import { AskBand, FormError } from "@/components/auth-card";
import { Field } from "@/components/field";
import { paymentText } from "@/components/order-status";
import { OrderTimeline } from "@/components/order-timeline";
import { errorMessage, request } from "@/lib/client-api";
import { formatDate, formatPrice } from "@/lib/format";
import { slugOfName } from "@/lib/standard-clothes";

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
const TITLES: Record<string, string> = { pending: "We have your order", needs_verification: "We have your order", confirmed: "Your order is confirmed", processing: "Being sewn now", shipped: "On its way to you", delivered: "It is yours", cancelled: "This order was cancelled" };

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
      setOrder(await request<TrackedOrder>("/api/checkout/track", { method: "POST", body: { orderNumber: orderNumber.trim(), email: email.trim() } }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AskBand title="Where is it?">
        <form onSubmit={submit} className="grid lg:grid-cols-[1fr_1fr_auto] gap-3.5 items-end">
          <Field label="Order number" required maxLength={40} placeholder="VK-" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
          <Field label="Email used for the order" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" disabled={loading} className="min-h-[54px] px-8 bg-white text-varkaya-dark text-lg font-medium hover:opacity-90 disabled:opacity-60">{loading ? "Looking…" : "Find my order"}</button>
        </form>
        <p className="mt-4">The number is in your confirmation email.</p>
        <div className="mt-4 max-w-2xl"><FormError message={error} /></div>
      </AskBand>
      {order && (
        <section role="status" className="bg-block-stone">
          <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-10 lg:py-[70px]">
            <div className="flex flex-wrap justify-between items-end gap-3 mb-8 lg:mb-10"><h2 className="display">{TITLES[order.status] ?? order.status}</h2><p className="text-lg">{order.orderNumber}, ordered on {formatDate(order.createdAt)}</p></div>
            <OrderTimeline status={order.status} slugs={order.items.flatMap((i) => slugOfName(i.name) ?? [])} />
            <div className="flex flex-wrap justify-between gap-5 mt-6 lg:mt-12 pt-5 border-t border-varkaya-dark text-lg">
              <ul>{order.items.map((i, n) => <li key={n}>{i.quantity} × {i.name}{(i.size || i.color) && `, ${[i.color, i.size && `size ${i.size}`].filter(Boolean).join(", ")}`}</li>)}</ul>
              <p>{paymentText(order.paymentMethod, order.paymentStatus)}<br />{formatPrice(order.total)}</p>
              {order.trackingNumber && <p>Courier number<br /><strong className="font-medium">{order.trackingNumber}</strong></p>}
              <Link href="/contact" className="underline underline-offset-4">Ask about this order</Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
