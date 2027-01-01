"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormError } from "@/components/auth-card";
import { ItemOptions } from "@/components/cart-line";
import { Field } from "@/components/field";
import { ProductThumb } from "@/components/product-picture";
import { Giant } from "@/components/stage";
import { OrderStatus, paymentText } from "@/components/order-status";
import { OrderTimeline } from "@/components/order-timeline";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth-context";
import { errorMessage, request } from "@/lib/client-api";
import { formatDate, formatPrice } from "@/lib/format";
import { BODY, Measurements, readMeasurements, saveMeasurements } from "@/lib/size-advice";
import { isPakistaniMobile } from "@/lib/validate";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentInstructions: string | null;
  trackingNumber: string | null;
  subtotal: string;
  shippingCost: string;
  discount: string;
  total: string;
  createdAt: string;
  shippingAddress: { fullName: string; address: string; city: string; province: string; phone: string };
  items: { id: string; name: string; quantity: number; price: string; size: string | null; color: string | null; customSize: string | null; product: { slug: string; images: { url: string }[] } | null }[];
}

const TABS = { orders: "Orders", measurements: "Measurements", profile: "Details" };
type Tab = keyof typeof TABS;

export function AccountView() {
  const { customer, token, logout, loading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("orders");

  useEffect(() => { if (!loading && !customer) router.replace("/login"); }, [customer, loading, router]);
  if (!customer || !token) return <div className="py-32 text-center text-lg">{loading ? "Loading…" : "Taking you to the sign-in page…"}</div>;

  return (
    <>
      <div data-under-header="light" className="bg-block-clay text-varkaya-dark">
        <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-[calc(var(--header-h)+1.25rem)] lg:pt-[calc(var(--header-h)+1.75rem)]">
          <div className="-ml-1 lg:-ml-3"><Giant max={230}>Your account</Giant></div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 mt-5 lg:mt-9"><p className="text-lg">Signed in as {customer.name}</p><button type="button" onClick={logout} className="min-h-11 underline underline-offset-4">Sign out</button></div>
          <div role="group" aria-label="Account" className="flex gap-6 lg:gap-10 mt-2 overflow-x-auto [scrollbar-width:none]">
            {(Object.keys(TABS) as Tab[]).map((t) => <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={`flex-none min-h-14 border-b-4 text-[19px] lg:text-[28px] font-medium tracking-[-0.03em] ${tab === t ? "border-varkaya-dark" : "border-transparent hover:border-varkaya-dark/30"}`}>{TABS[t]}</button>)}
          </div>
        </div>
      </div>
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-8 lg:py-14 min-h-[420px]">{tab === "orders" ? <Orders token={token} /> : tab === "measurements" ? <MyMeasurements /> : <Profile />}</div>
    </>
  );
}

function Orders({ token }: { token: string }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { request<Order[]>("/api/checkout/my-orders", { token }).then(setOrders).catch((err) => setError(errorMessage(err))); }, [token]);

  if (error) return <FormError message={error} />;
  if (!orders) return <p className="text-varkaya-text-light">Loading your orders…</p>;
  if (orders.length === 0) return <div><h2 className="display">No orders yet</h2><p className="mt-4 mb-7 text-lg">Your orders will be here, with every step of the way.</p><Link href="/products" className="btn-primary">Shop all</Link></div>;

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <details key={order.id} className="border-b border-varkaya-dark/25 py-2 lg:py-4" open={!!order.paymentInstructions}>
          <summary className="cursor-pointer list-none grid grid-cols-[132px_1fr] lg:grid-cols-[260px_1fr_auto] gap-4 lg:gap-9 items-center py-3">
            <span className="grid grid-cols-2 gap-1">{order.items.slice(0, 2).map((item) => <ProductThumb key={item.id} product={{ slug: item.product?.slug ?? item.name, images: item.product?.images ?? [] }} colour={item.color} className="h-[92px] lg:h-[170px]" />)}</span>
            <span><OrderStatus status={order.status} /><span className="block mt-1.5 text-lg">{order.items.map((i) => i.name).join(", ")}</span><span className="text-varkaya-text-light">{order.orderNumber}, {formatDate(order.createdAt)}</span></span>
            <strong className="col-start-2 lg:col-start-auto text-xl font-medium">{formatPrice(order.total)}</strong>
          </summary>
          <div className="pt-4 pb-6 space-y-7">
            <OrderTimeline status={order.status} slugs={order.items.flatMap((i) => i.product?.slug ?? [])} />
            {order.paymentInstructions && <div className="border-l-4 border-varkaya-primary bg-white p-4"><strong className="block mb-1">How to pay</strong>{order.paymentInstructions}</div>}
            {order.trackingNumber && <p>Courier tracking number: <strong className="font-mono">{order.trackingNumber}</strong></p>}
            <div className="space-y-3 border-t border-varkaya-dark/20 pt-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <ProductThumb product={{ slug: item.product?.slug ?? item.name, images: item.product?.images ?? [] }} colour={item.color} className="w-16 h-20 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    {item.product ? <Link href={`/products/${item.product.slug}`} className="font-medium hover:text-varkaya-primary">{item.name}</Link> : <span className="font-medium">{item.name}</span>} × {item.quantity}
                    <ItemOptions item={item} />
                  </div>
                  <span>{formatPrice(Number(item.price) * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4 border-t border-varkaya-dark/20 pt-4">
              <p>{order.shippingAddress.fullName}<br />{order.shippingAddress.address}<br />{order.shippingAddress.city}, {order.shippingAddress.province}<br />{order.shippingAddress.phone}</p>
              <div className="sm:text-right space-y-1">
                <p>Subtotal {formatPrice(order.subtotal)}</p>
                {Number(order.discount) > 0 && <p>Discount −{formatPrice(order.discount)}</p>}
                <p>Delivery {Number(order.shippingCost) > 0 ? formatPrice(order.shippingCost) : "free"}</p>
                <p>{paymentText(order.paymentMethod, order.paymentStatus)}</p>
              </div>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

function MyMeasurements() {
  const { toast } = useToast();
  const [body, setBody] = useState<Measurements>({});
  useEffect(() => setBody(readMeasurements()), []);

  return (
    <form onSubmit={(e) => { e.preventDefault(); saveMeasurements(body); toast("Measurements saved"); }} className="max-w-[760px]">
      <h2 className="display">Your measurements</h2><p className="text-lg mt-4 mb-7">We use these to suggest your size and to fill in custom tailoring requests. They stay in this browser and are not sent to us until you ask for a custom piece. All in inches.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        {BODY.map((b) => <label key={b} className="font-medium">{b}<input type="number" inputMode="decimal" min={5} max={100} step={0.5} value={body[b] ?? ""} onChange={(e) => setBody({ ...body, [b]: e.target.value })} className="field mt-1 px-3 py-2.5 text-base sm:text-sm" /></label>)}
      </div>
      <div className="flex items-center gap-6"><button type="submit" className="btn-primary">Save</button><button type="button" onClick={() => { setBody({}); saveMeasurements({}); toast("Measurements deleted"); }} className="text-sm underline underline-offset-4">Delete them</button></div>
      <p className="mt-6"><Link href="/size-guide" className="underline">How to measure</Link></p>
    </form>
  );
}

function Profile() {
  const { customer, updateProfile } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ name: customer!.name, phone: customer!.phone ?? "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const addresses = customer!.addresses ?? [];

  async function save(data: Parameters<typeof updateProfile>[0], message: string) {
    setError("");
    setSaving(true);
    try {
      await updateProfile(data);
      toast(message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return setError("Please enter your name");
    if (form.phone.trim() && !isPakistaniMobile(form.phone)) return setError("Please enter a mobile number such as 0300 1234567");
    void save({ name: form.name.trim(), phone: form.phone.trim() }, "Profile saved");
  }

  return (
    <div className="max-w-[760px] space-y-12">
      <form onSubmit={submit} className="space-y-[18px]"><h2 className="display mb-7">Your details</h2>
        <Field label="Email" type="email" value={customer!.email} disabled />
        <Field label="Full name" autoComplete="name" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <FormError message={error} />
        <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving…" : "Save changes"}</button>
      </form>
      {addresses.length > 0 && (
        <section>
          <h2 className="text-[28px] font-medium tracking-[-0.03em] mb-3">Saved addresses</h2>
          <ul className="space-y-3">
            {addresses.map((a, i) => (
              <li key={i} className="bg-white p-5 flex justify-between gap-4">
                <span>{a.fullName}<br />{a.address}<br />{a.city}, {a.province}</span>
                <button onClick={() => save({ addresses: addresses.filter((_, n) => n !== i) }, "Address removed")} disabled={saving} className="underline underline-offset-4 min-h-11 self-start">Remove</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p><Link href="/forgot-password" className="underline underline-offset-4">Change your password</Link></p>
    </div>
  );
}
