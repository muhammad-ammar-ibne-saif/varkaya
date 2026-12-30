"use client";

import { Check, Clock } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ItemOptions } from "@/components/cart-line";
import { Field } from "@/components/field";
import { useAuth } from "@/lib/auth-context";
import { cartIssue, itemKey, useCart } from "@/lib/cart-context";
import { errorMessage, request, RequestError } from "@/lib/client-api";
import { formatPrice, imageUrl } from "@/lib/format";
import type { ShippingMethod } from "@/lib/types";
import { isEmail, isPakistaniMobile } from "@/lib/validate";

const PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Gilgit-Baltistan", "Azad Kashmir"];
const EMPTY = { fullName: "", email: "", phone: "", address: "", city: "", province: "Punjab", postalCode: "", notes: "" };
type FormKey = keyof typeof EMPTY;

interface PlacedOrder {
  orderNumber: string;
  confirmed: boolean;
  email: string;
  instructions?: string;
}

export function CheckoutView() {
  const { items, ready, subtotal, clearCart, refresh } = useCart();
  const { customer, token, loading: authLoading, updateProfile } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FormKey, string>>>({});
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<{ method: string; label: string }[]>([]);
  const [optionsState, setOptionsState] = useState<"loading" | "ready" | "failed">("loading");
  const [shippingId, setShippingId] = useState("");
  const [payment, setPayment] = useState("");
  const [saveAddress, setSaveAddress] = useState(true);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discount: number } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // When the connection drops after the shop saved the order, pressing the button again finds that order instead of making a second one.
  const attempt = useRef({ content: "", id: "" });

  async function loadOptions() {
    setOptionsState("loading");
    try {
      const [shipping, payments] = await Promise.all([
        request<ShippingMethod[]>("/api/checkout/shipping-methods"),
        request<{ method: string; label: string }[]>("/api/checkout/payment-methods"),
      ]);
      setShippingMethods(shipping);
      setPaymentMethods(payments);
      setShippingId(shipping[0]?.id ?? "");
      setOptionsState("ready");
    } catch {
      setOptionsState("failed");
    }
  }
  useEffect(() => { void loadOptions(); }, []);
  useEffect(() => { if (ready) void refresh(); }, [ready, refresh]);

  // Fill in what the account knows, but never overwrite what was typed.
  useEffect(() => {
    if (!customer) return;
    const saved = customer.addresses?.[0];
    setForm((f) => ({
      ...f,
      fullName: f.fullName || saved?.fullName || customer.name,
      email: f.email || customer.email,
      phone: f.phone || saved?.phone || customer.phone || "",
      ...(!f.address && saved && { address: saved.address, city: saved.city, province: saved.province, postalCode: saved.postalCode ?? "" }),
    }));
  }, [customer]);

  const customSubtotal = items.filter((i) => i.customSize).reduce((sum, i) => sum + i.price * i.quantity, 0);
  const allowedPayments = customSubtotal > 0 ? paymentMethods.filter((m) => m.method !== "cod") : paymentMethods;
  const selectedPayment = allowedPayments.find((m) => m.method === payment) ?? allowedPayments[0];
  const cost = (m: ShippingMethod) => (m.freeAbove !== null && subtotal >= Number(m.freeAbove) ? 0 : Number(m.price));
  const shipping = shippingMethods.find((m) => m.id === shippingId);
  const shippingCost = shipping ? cost(shipping) : 0;
  const discount = promo?.discount ?? 0;
  const total = subtotal - discount + shippingCost;
  const advance = customSubtotal > 0 ? Math.min(Math.round(customSubtotal / 2), total) : 0;
  const blocked = items.some(cartIssue);

  // The discount depends on the subtotal, so check the code again when the cart changes.
  const promoCode = promo?.code;
  useEffect(() => {
    if (!promoCode) return;
    let stale = false;
    request<{ discount: number }>("/api/checkout/validate-promo", { method: "POST", body: { code: promoCode, subtotal } })
      .then((r) => { if (!stale) setPromo({ code: promoCode, discount: r.discount }); })
      .catch((err) => {
        if (stale) return;
        setPromo(null);
        setPromoError(errorMessage(err));
      });
    return () => { stale = true; };
  }, [promoCode, subtotal]);

  async function applyPromo() {
    const code = promoInput.trim();
    if (!code) return;
    setPromoError("");
    try {
      const r = await request<{ code: string; discount: number }>("/api/checkout/validate-promo", { method: "POST", body: { code, subtotal } });
      setPromo({ code: r.code, discount: r.discount });
      setPromoInput("");
    } catch (err) {
      setPromoError(errorMessage(err));
    }
  }

  function validate() {
    const found: typeof errors = {};
    if (!form.fullName.trim()) found.fullName = "Please enter your name";
    if (!isEmail(form.email)) found.email = "Please enter a valid email address";
    if (!isPakistaniMobile(form.phone)) found.phone = "Please enter a mobile number such as 0300 1234567";
    if (form.address.trim().length < 5) found.address = "Please enter your full address";
    if (!form.city.trim()) found.city = "Please enter your city";
    setErrors(found);
    return found;
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const first = Object.keys(validate())[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (!selectedPayment) return;
    setPlacing(true);
    const shippingAddress = {
      fullName: form.fullName.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      province: form.province,
      postalCode: form.postalCode.trim() || undefined,
      phone: form.phone.trim(),
    };
    const body = {
      items: items.map(({ productId, variantId, size, color, customSize, quantity }) => ({ productId, variantId, size, color, customSize, quantity })),
      customerName: form.fullName,
      customerEmail: form.email,
      customerPhone: form.phone,
      shippingAddress,
      paymentMethod: selectedPayment.method,
      shippingMethodId: shippingId || undefined,
      promoCode: promo?.code,
      notes: form.notes || undefined,
      expectedTotal: total,
    };
    const content = JSON.stringify(body);
    // A changed order is a new one. Browsers only offer randomUUID on secure addresses.
    if (attempt.current.content !== content) attempt.current = { content, id: crypto.randomUUID?.() ?? "" };
    try {
      const { order, payment: due } = await request<{ order: { orderNumber: string; status: string }; payment?: { instructions: string } }>("/api/checkout", {
        method: "POST",
        token,
        body: { ...body, checkoutId: attempt.current.id || undefined },
      });
      attempt.current = { content: "", id: "" };
      setPlaced({ orderNumber: order.orderNumber, confirmed: order.status === "confirmed", email: form.email.trim(), instructions: due?.instructions });
      clearCart();
      window.scrollTo(0, 0);
      if (customer && saveAddress) {
        const others = (customer.addresses ?? []).filter((a) => a.address !== shippingAddress.address);
        updateProfile({ addresses: [shippingAddress, ...others].slice(0, 5) }).catch(() => {});
      }
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof RequestError && (err.status === 400 || err.status === 409)) void refresh();
    } finally {
      setPlacing(false);
    }
  }

  if (placed) {
    const Icon = placed.confirmed ? Check : Clock;
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24 text-center">
        <div className="w-16 h-16 mx-auto mb-6 bg-varkaya-green/10 text-varkaya-green flex items-center justify-center"><Icon size={30} /></div>
        <h1 className="font-heading text-4xl font-normal mb-3">{placed.confirmed ? "Thank you, your order is confirmed" : "Order received, payment needed"}</h1>
        <p className="text-sm mb-2">Order number <strong className="font-mono">{placed.orderNumber}</strong></p>
        <p className="text-sm text-varkaya-text-light mb-6">We are sending the details to {placed.email}.</p>
        {placed.instructions && <div className="bg-varkaya-gold/15 border border-varkaya-gold/40 p-5 mb-6 text-left text-sm"><strong className="block mb-1">How to pay</strong>{placed.instructions}</div>}
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/products" className="btn-primary">Continue shopping</Link>
          <Link href={customer ? "/account" : "/track-order"} className="btn-outline">{customer ? "My orders" : "Track order"}</Link>
        </div>
      </div>
    );
  }

  if (!ready || authLoading) return <div className="py-32 text-center text-sm text-varkaya-text-light">Loading…</div>;
  if (items.length === 0) {
    return (
      <div className="px-4 py-24 text-center">
        <h1 className="font-heading text-3xl font-normal mb-6">Your bag is empty</h1>
        <Link href="/products" className="btn-primary">Shop all</Link>
      </div>
    );
  }

  const field = (name: FormKey) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm({ ...form, [name]: e.target.value });
      setErrors({ ...errors, [name]: undefined });
    },
  });
  const option = (selected: boolean) => `flex items-center gap-3 p-4 border bg-white cursor-pointer ${selected ? "border-varkaya-primary ring-1 ring-varkaya-primary" : "border-gray-200 hover:border-gray-400"}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <h1 className="font-heading text-3xl sm:text-4xl font-normal mb-2">Checkout</h1>
      {!customer && <p className="text-sm text-varkaya-text-light">Have an account? <Link href="/login?next=/checkout" className="text-varkaya-primary underline">Sign in</Link>, or continue as a guest.</p>}

      <form ref={formRef} onSubmit={placeOrder} noValidate className="grid lg:grid-cols-3 gap-8 lg:gap-12 items-start mt-8">
        <div className="lg:col-span-2 space-y-10 min-w-0">
          <section>
            <h2 className="font-heading text-2xl mb-4">Delivery address</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full name" autoComplete="name" maxLength={100} className="sm:col-span-2" {...field("fullName")} />
              <Field label="Email" type="email" autoComplete="email" maxLength={254} {...field("email")} />
              <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} placeholder="0300 1234567" {...field("phone")} />
              <Field label="Address" autoComplete="street-address" maxLength={500} placeholder="House, street, area" className="sm:col-span-2" {...field("address")} />
              <Field label="City" autoComplete="address-level2" maxLength={100} {...field("city")} />
              <div>
                <label htmlFor="province" className="field-label">Province</label>
                <select id="province" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} className="field">{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select>
              </div>
              <Field label="Postal code (optional)" autoComplete="postal-code" inputMode="numeric" maxLength={20} {...field("postalCode")} />
            </div>
            {customer && <label className="flex items-center gap-2 mt-4 text-sm"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="accent-varkaya-primary w-4 h-4" />Save this address to my account</label>}
          </section>

          {optionsState === "failed" && <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">Delivery and payment options could not be loaded. <button type="button" onClick={loadOptions} className="underline font-medium">Try again</button></div>}
          {optionsState === "loading" && <p className="text-sm text-varkaya-text-light">Loading delivery and payment options…</p>}

          {shippingMethods.length > 0 && (
            <fieldset>
              <legend className="font-heading text-2xl mb-4">Delivery</legend>
              <div className="space-y-3">
                {shippingMethods.map((m) => (
                  <label key={m.id} className={option(m.id === shippingId)}>
                    <input type="radio" name="shipping" checked={m.id === shippingId} onChange={() => setShippingId(m.id)} className="accent-varkaya-primary w-4 h-4" />
                    <span className="flex-1"><span className="block text-sm font-medium">{m.name}</span><span className="block text-xs text-varkaya-text-light">{m.estimatedDays || m.description}</span></span>
                    <span className="text-sm font-medium">{cost(m) === 0 ? "Free" : formatPrice(cost(m))}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {optionsState === "ready" && (
            <fieldset>
              <legend className="font-heading text-2xl mb-4">Payment</legend>
              {customSubtotal > 0 && <p className="text-sm text-varkaya-text-light mb-3">Items made to measure need an advance, so cash on delivery is not available for this order.</p>}
              <div className="space-y-3">
                {allowedPayments.map((m) => (
                  <label key={m.method} className={option(m === selectedPayment)}>
                    <input type="radio" name="payment" checked={m === selectedPayment} onChange={() => setPayment(m.method)} className="accent-varkaya-primary w-4 h-4" />
                    <span><span className="block text-sm font-medium">{m.label}</span><span className="block text-xs text-varkaya-text-light">{m.method === "cod" ? "Pay when your order arrives" : "You get the payment details after placing the order"}</span></span>
                  </label>
                ))}
                {allowedPayments.length === 0 && <p role="alert" className="text-sm text-red-600">No payment method is available for this order right now. Please contact us.</p>}
              </div>
            </fieldset>
          )}

          <div>
            <label htmlFor="notes" className="field-label">Order notes (optional)</label>
            <textarea id="notes" rows={3} maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="field resize-y" />
          </div>
        </div>

        <aside className="bg-white border border-gray-100 p-6 lg:sticky lg:top-24 min-w-0">
          <div className="flex justify-between items-baseline mb-4"><h2 className="font-heading text-2xl">Your order</h2><Link href="/cart" className="text-sm text-varkaya-primary hover:underline">Edit</Link></div>
          <div className="space-y-4 mb-5 max-h-80 overflow-y-auto">
            {items.map((item) => (
              <div key={itemKey(item)} className="flex gap-3">
                <div className="w-12 h-16 bg-gray-100 flex-shrink-0 overflow-hidden">{item.image && <img src={imageUrl(item.image, 150)} alt="" className="w-full h-full object-cover" />}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{item.name} × {item.quantity}</div>
                  <ItemOptions item={item} />
                  {cartIssue(item) && <p role="alert" className="text-xs text-red-600 mt-1">{cartIssue(item)}</p>}
                </div>
                <span className="text-sm whitespace-nowrap">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          {promo ? (
            <div className="flex justify-between items-center text-sm bg-varkaya-green/10 px-3 py-2.5 mb-4"><span>Code <strong>{promo.code}</strong> applied</span><button type="button" onClick={() => setPromo(null)} className="underline text-xs">Remove</button></div>
          ) : (
            <div className="flex gap-2 mb-4">
              <input aria-label="Promo code" value={promoInput} maxLength={50} onChange={(e) => { setPromoInput(e.target.value); setPromoError(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void applyPromo(); } }} placeholder="Promo code" className="field px-3 py-2.5 min-w-0" />
              <button type="button" onClick={applyPromo} className="px-4 border border-varkaya-primary text-varkaya-primary text-sm">Apply</button>
            </div>
          )}
          {promoError && <p role="alert" className="text-xs text-red-600 -mt-2 mb-4">{promoError}</p>}

          <dl className="space-y-2 text-sm border-t border-gray-100 pt-4">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-varkaya-green"><dt>Discount</dt><dd>−{formatPrice(discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{shippingCost === 0 ? "Free" : formatPrice(shippingCost)}</dd></div>
            <div className="flex justify-between font-semibold text-base border-t border-gray-100 pt-3"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
            {advance > 0 && (
              <>
                <div className="flex justify-between text-varkaya-primary font-medium"><dt>Advance to pay now</dt><dd>{formatPrice(advance)}</dd></div>
                <div className="flex justify-between text-varkaya-text-light"><dt>Due on delivery</dt><dd>{formatPrice(total - advance)}</dd></div>
              </>
            )}
          </dl>

          {error && <p role="alert" className="mt-4 bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={placing || blocked || optionsState !== "ready" || !selectedPayment} className="btn-primary w-full mt-5">{placing ? "Placing order…" : "Place order"}</button>
          <p className="text-xs text-varkaya-text-light mt-3">By placing the order you accept our <Link href="/terms" className="underline">terms</Link> and <Link href="/refund" className="underline">return policy</Link>.</p>
        </aside>
      </form>
    </div>
  );
}
