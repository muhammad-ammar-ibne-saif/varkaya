"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormError } from "@/components/auth-card";
import { ItemOptions } from "@/components/cart-line";
import { Field } from "@/components/field";
import { OrderStatus, paymentText } from "@/components/order-status";
import { OrderTimeline } from "@/components/order-timeline";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth-context";
import { errorMessage, request } from "@/lib/client-api";
import { formatDate, formatPrice, imageUrl } from "@/lib/format";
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

const TABS = { orders: "Orders", measurements: "Measurements", profile: "Profile and addresses" };
type Tab = keyof typeof TABS;

export function AccountView() {
  const { customer, token, logout, loading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("orders");

  useEffect(() => { if (!loading && !customer) router.replace("/login"); }, [customer, loading, router]);
  if (!customer || !token) return <div className="py-32 text-center text-sm text-varkaya-text-light">{loading ? "Loading…" : "Taking you to the sign-in page…"}</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="flex items-start justify-between gap-4 mb-8">
        <div><h1 className="font-heading text-4xl font-normal">My account</h1><p className="text-sm text-varkaya-text-light mt-1">Signed in as {customer.name}</p></div>
        <button onClick={logout} className="text-sm text-red-600 hover:underline py-2">Sign out</button>
      </div>
      <div className="flex gap-2 mb-8 border-b border-varkaya-primary/10">
        {(Object.keys(TABS) as Tab[]).map((t) => <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={`px-4 py-3 text-sm -mb-px border-b-2 ${tab === t ? "border-varkaya-primary text-varkaya-primary font-medium" : "border-transparent text-varkaya-text-light"}`}>{TABS[t]}</button>)}
      </div>
      {tab === "orders" ? <Orders token={token} /> : tab === "measurements" ? <MyMeasurements /> : <Profile />}
    </div>
  );
}

function Orders({ token }: { token: string }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { request<Order[]>("/api/checkout/my-orders", { token }).then(setOrders).catch((err) => setError(errorMessage(err))); }, [token]);

  if (error) return <FormError message={error} />;
  if (!orders) return <p className="text-sm text-varkaya-text-light">Loading your orders…</p>;
  if (orders.length === 0) return <div className="text-center py-12"><p className="text-sm text-varkaya-text-light mb-6">You have no orders yet.</p><Link href="/products" className="btn-primary">Shop all</Link></div>;

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <details key={order.id} className="bg-white border border-gray-100" open={!!order.paymentInstructions}>
          <summary className="p-5 cursor-pointer flex flex-wrap items-center gap-x-4 gap-y-2">
            <strong className="font-mono text-sm">{order.orderNumber}</strong>
            <span className="text-sm text-varkaya-text-light">{formatDate(order.createdAt)}</span>
            <span className="ml-auto flex items-center gap-3"><OrderStatus status={order.status} /><strong className="text-sm">{formatPrice(order.total)}</strong></span>
          </summary>
          <div className="px-5 pb-5 text-sm space-y-4">
            <OrderTimeline status={order.status} />
            {order.paymentInstructions && <div className="bg-varkaya-gold/15 border border-varkaya-gold/40 p-4"><strong className="block mb-1">How to pay</strong>{order.paymentInstructions}</div>}
            {order.trackingNumber && <p>Courier tracking number: <strong className="font-mono">{order.trackingNumber}</strong></p>}
            <div className="space-y-3 border-t border-gray-100 pt-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <div className="w-12 h-16 bg-gray-100 overflow-hidden flex-shrink-0">{item.product?.images[0] && <img src={imageUrl(item.product.images[0].url, 150)} alt="" className="w-full h-full object-cover" />}</div>
                  <div className="flex-1 min-w-0">
                    {item.product ? <Link href={`/products/${item.product.slug}`} className="font-medium hover:text-varkaya-primary">{item.name}</Link> : <span className="font-medium">{item.name}</span>} × {item.quantity}
                    <ItemOptions item={item} />
                  </div>
                  <span>{formatPrice(Number(item.price) * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4 border-t border-gray-100 pt-4 text-varkaya-text-light">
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
    <form onSubmit={(e) => { e.preventDefault(); saveMeasurements(body); toast("Measurements saved"); }} className="max-w-md">
      <p className="text-sm text-varkaya-text mb-5">We use these to suggest your size and to fill in custom tailoring requests. They stay in this browser and are not sent to us until you ask for a custom piece. All in inches.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        {BODY.map((b) => <label key={b} className="text-xs text-varkaya-text">{b}<input type="number" inputMode="decimal" min={5} max={100} step={0.5} value={body[b] ?? ""} onChange={(e) => setBody({ ...body, [b]: e.target.value })} className="field mt-1 px-3 py-2.5 text-base sm:text-sm" /></label>)}
      </div>
      <div className="flex items-center gap-6"><button type="submit" className="btn-primary">Save</button><button type="button" onClick={() => { setBody({}); saveMeasurements({}); toast("Measurements deleted"); }} className="text-sm underline underline-offset-4">Delete them</button></div>
      <p className="text-sm mt-6"><Link href="/size-guide" className="underline">How to measure</Link></p>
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
    <div className="max-w-md space-y-10">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" value={customer!.email} disabled />
        <Field label="Full name" autoComplete="name" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <FormError message={error} />
        <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving…" : "Save changes"}</button>
      </form>
      {addresses.length > 0 && (
        <section>
          <h2 className="font-heading text-2xl mb-3">Saved addresses</h2>
          <ul className="space-y-3">
            {addresses.map((a, i) => (
              <li key={i} className="bg-white border border-gray-100 p-4 text-sm flex justify-between gap-4">
                <span>{a.fullName}<br />{a.address}<br />{a.city}, {a.province}</span>
                <button onClick={() => save({ addresses: addresses.filter((_, n) => n !== i) }, "Address removed")} disabled={saving} className="text-red-600 hover:underline self-start">Remove</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-sm"><Link href="/forgot-password" className="text-varkaya-primary underline">Change your password</Link></p>
    </div>
  );
}
