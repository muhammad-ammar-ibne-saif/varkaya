"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ItemOptions } from "@/components/cart-line";
import { ProductThumb } from "@/components/product-picture";
import { Giant } from "@/components/stage";
import { isCutout, picturesOf } from "@/lib/standard-clothes";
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

interface PlacedOrder { pictures: string[];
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
      const pictures = [...new Set(items.map((i) => imageUrl(picturesOf({ slug: i.slug, images: [{ url: i.image }] }, i.color)[0], 500) ?? ""))].filter((u) => u && isCutout(u)).slice(0, 3);
      setPlaced({ pictures, orderNumber: order.orderNumber, confirmed: order.status === "confirmed", email: form.email.trim(), instructions: due?.instructions });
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

  const top = (title: string) => (
    <div data-under-header="dark" className="bg-varkaya-primary text-white">
      <div className="max-w-[1680px] mx-auto px-3.5 lg:px-9 pt-[calc(var(--header-h)+1.25rem)] lg:pt-[calc(var(--header-h)+1.5rem)] pb-6 lg:pb-11"><Giant max={200}>{title}</Giant></div>
    </div>
  );

  if (placed) {
    return (
      <>
        {top("Thank you")}
        <section role="status" className="grid lg:grid-cols-2 bg-block-sky">
          <div className="px-5 sm:px-8 lg:px-12 py-10 lg:py-24">
            <h2 className="display">{placed.confirmed ? "We start sewing now." : "One step left: the payment."}</h2>
            <p className="mt-6 text-xl">Order number <strong className="font-medium">{placed.orderNumber}</strong></p>
            <p className="mt-1 mb-7 text-lg">We are sending the details to {placed.email}.</p>
            {placed.instructions && <div className="bg-white border-l-4 border-varkaya-primary p-5 mb-7 whitespace-pre-line"><strong className="block mb-1 font-medium">How to pay</strong>{placed.instructions}</div>}
            <div className="flex flex-wrap gap-2.5"><Link href={customer ? "/account" : "/track-order"} className="btn-primary">{customer ? "My orders" : "Track this order"}</Link><Link href="/products" className="btn-outline">Keep shopping</Link></div>
          </div>
          <div aria-hidden="true" className="relative min-h-[300px] lg:min-h-[520px] bg-block-clay overflow-hidden flex items-center justify-center">{placed.pictures.map((src) => <img key={src} src={src} alt="" className="w-[38%] h-auto -mx-[7%] drop-shadow-[18px_18px_18px_rgba(20,10,8,.35)]" />)}</div>
        </section>
      </>
    );
  }

  if (!ready || authLoading) return <>{top("Checkout")}<p className="px-5 py-16 text-lg">Loading…</p></>;
  if (items.length === 0) {
    return (
      <>{top("Checkout")}<div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-14 lg:py-24"><h2 className="display mb-7">Your cart is empty</h2><Link href="/products" className="btn-primary">Shop all</Link></div></>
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
  const option = (selected: boolean) => `flex items-center gap-3.5 min-h-[74px] px-4 py-2.5 border bg-white cursor-pointer ${selected ? "border-varkaya-dark ring-2 ring-varkaya-dark" : "border-varkaya-dark/40 hover:border-varkaya-dark"}`;

  return (
    <>
      {top("Checkout")}
      {!customer && <p className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 lg:pt-12 text-lg">Have an account? <Link href="/login?next=/checkout" className="underline underline-offset-4">Sign in</Link>, or continue as a guest.</p>}

      <form ref={formRef} onSubmit={placeOrder} noValidate className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)] mt-6 lg:mt-8">
        <div className="min-w-0 px-5 sm:px-8 lg:pl-12 lg:pr-[72px] pb-10 lg:pb-20 space-y-11 lg:space-y-16 max-w-[1200px] w-full lg:ml-auto">
          <section>
            <h2 className="display mb-6">Where to?</h2>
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
            {customer && <label className="flex items-center gap-2 mt-4 text-sm"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="accent-varkaya-primary w-[22px] h-[22px] flex-shrink-0" />Save this address to my account</label>}
          </section>

          {optionsState === "failed" && <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">Delivery and payment options could not be loaded. <button type="button" onClick={loadOptions} className="underline font-medium">Try again</button></div>}
          {optionsState === "loading" && <p className="text-varkaya-text-light">Loading delivery and payment options…</p>}

          {shippingMethods.length > 0 && (
            <fieldset>
              <legend className="display mb-6">How fast?</legend>
              <div className="space-y-2.5">
                {shippingMethods.map((m) => (
                  <label key={m.id} className={option(m.id === shippingId)}>
                    <input type="radio" name="shipping" checked={m.id === shippingId} onChange={() => setShippingId(m.id)} className="accent-varkaya-primary w-[22px] h-[22px] flex-shrink-0" />
                    <span className="flex-1"><span className="block text-lg font-medium">{m.name}</span><span className="block text-varkaya-text-light">{m.estimatedDays || m.description}</span></span>
                    <span className="text-sm font-medium">{cost(m) === 0 ? "Free" : formatPrice(cost(m))}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {optionsState === "ready" && (
            <fieldset>
              <legend className="display mb-6">How will you pay?</legend>
              {customSubtotal > 0 && <p className="text-varkaya-text-light mb-3">Items made to measure need an advance, so cash on delivery is not available for this order.</p>}
              <div className="space-y-2.5">
                {allowedPayments.map((m) => (
                  <label key={m.method} className={option(m === selectedPayment)}>
                    <input type="radio" name="payment" checked={m === selectedPayment} onChange={() => setPayment(m.method)} className="accent-varkaya-primary w-[22px] h-[22px] flex-shrink-0" />
                    <span><span className="block text-lg font-medium">{m.label}</span><span className="block text-varkaya-text-light">{m.method === "cod" ? "Pay when your order arrives" : "You get the payment details after placing the order"}</span></span>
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

        <aside className="bg-varkaya-dark text-white min-w-0 px-5 sm:px-8 lg:px-12 py-8 lg:py-14"><div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
          <div className="flex justify-between items-baseline mb-4"><h2 className="text-[26px] font-medium tracking-[-0.03em]">Your order</h2><Link href="/cart" className="py-2 underline underline-offset-4">Change</Link></div>
          <div className="space-y-4 mb-5 max-h-80 overflow-y-auto">
            {items.map((item) => (
              <div key={itemKey(item)} className="flex gap-3">
                <ProductThumb product={{ slug: item.slug, images: [{ url: item.image }] }} colour={item.color} className="w-16 h-20 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{item.name} × {item.quantity}</div>
                  <ItemOptions item={item} />
                  {cartIssue(item) && <p role="alert" className="text-[#FFB4AB] mt-1">{cartIssue(item)}</p>}
                </div>
                <span className="whitespace-nowrap tabular-nums">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          {promo ? (
            <div className="flex justify-between items-center bg-white/10 px-4 py-3 mb-4"><span>Code <strong>{promo.code}</strong> applied</span><button type="button" onClick={() => setPromo(null)} className="underline text-xs">Remove</button></div>
          ) : (
            <div className="flex gap-2 mb-4">
              <input aria-label="Promo code" value={promoInput} maxLength={50} onChange={(e) => { setPromoInput(e.target.value); setPromoError(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void applyPromo(); } }} placeholder="Promo code" className="field px-3 py-2.5 min-w-0" />
              <button type="button" onClick={applyPromo} className="px-5 min-h-[50px] border border-white font-medium hover:bg-white/10">Apply</button>
            </div>
          )}
          {promoError && <p role="alert" className="text-[#FFB4AB] -mt-2 mb-4">{promoError}</p>}

          <dl className="space-y-2.5 text-lg tabular-nums border-t border-white/35 pt-4">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between "><dt>Discount</dt><dd>−{formatPrice(discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{shippingCost === 0 ? "Free" : formatPrice(shippingCost)}</dd></div>
            <div className="flex justify-between text-[30px] font-medium tracking-[-0.03em] border-t border-white/35 pt-4"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
            {advance > 0 && (
              <>
                <div className="flex justify-between font-medium"><dt>Advance to pay now</dt><dd>{formatPrice(advance)}</dd></div>
                <div className="flex justify-between "><dt>Due on delivery</dt><dd>{formatPrice(total - advance)}</dd></div>
              </>
            )}
          </dl>

          {error && <p role="alert" className="mt-4 bg-white p-4 text-red-800">{error}</p>}
          <button type="submit" disabled={placing || blocked || optionsState !== "ready" || !selectedPayment} className="w-full mt-5 min-h-[66px] bg-white text-varkaya-dark text-lg font-medium hover:opacity-90 disabled:opacity-50">{placing ? "Placing order…" : "Place order"}</button>
          <p className="text-white/80 mt-4">By placing the order you accept our <Link href="/terms" className="underline">terms</Link> and <Link href="/refund" className="underline">return policy</Link>.</p>
        </div></aside>
      </form>
    </>
  );
}
