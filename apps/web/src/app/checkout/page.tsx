"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { customer } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<"shipping" | "payment" | "confirm">("shipping");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [orderResult, setOrderResult] = useState<{ orderNumber: string; paymentInstructions?: string } | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [promoError, setPromoError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    fullName: customer?.name || "",
    email: customer?.email || "",
    phone: customer?.phone || "",
    address: "",
    city: "",
    province: "Punjab",
    postalCode: "",
    paymentMethod: "cod" as "jazzcash" | "easypaisa" | "cod",
    notes: "",
  });

  const shippingCost = subtotal >= 5000 ? 0 : 250;
  const hasCustomSize = items.some((i) => i.isCustomSize);
  const customSizeItems = items.filter((i) => i.isCustomSize);
  const customSizeSubtotal = customSizeItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const advancePayment = hasCustomSize ? Math.round(customSizeSubtotal / 2) : 0;
  const total = subtotal - discount + shippingCost;

  if (items.length === 0 && !orderResult) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24 text-center">
        <h1 className="font-heading text-2xl sm:text-3xl font-light text-varkaya-dark mb-3">Nothing to checkout</h1>
        <Link href="/products" className="text-sm text-varkaya-primary hover:underline">Continue shopping</Link>
      </div>
    );
  }

  if (orderResult) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-8 py-16 sm:py-24 text-center">
        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-varkaya-green/10 flex items-center justify-center">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-varkaya-green"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
        <h1 className="font-heading text-2xl sm:text-3xl font-light text-varkaya-dark mb-2">Order Confirmed!</h1>
        <p className="text-sm text-varkaya-text-light mb-2">Order number: <span className="font-mono font-semibold text-varkaya-dark">{orderResult.orderNumber}</span></p>
        <p className="text-sm text-varkaya-text-light mb-6">We&apos;ve received your order and will update you on its status.</p>
        {orderResult.paymentInstructions && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-left text-sm text-amber-800">
            <strong>Payment Instructions:</strong>
            <p className="mt-1">{orderResult.paymentInstructions}</p>
          </div>
        )}
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/products" className="px-6 py-3 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90">Continue Shopping</Link>
          {customer && (
            <Link href="/account/orders" className="px-6 py-3 border border-varkaya-primary text-varkaya-primary text-xs tracking-[0.1em] uppercase font-semibold hover:bg-varkaya-primary hover:text-white transition-colors">View Orders</Link>
          )}
        </div>
      </div>
    );
  }

  async function applyPromo() {
    setPromoError("");
    try {
      const res = await fetch(`${API_URL}/api/checkout/validate-promo`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoCode, subtotal }) });
      if (!res.ok) { const err = await res.json(); setPromoError(err.error); return; }
      const data = await res.json();
      setDiscount(data.discount);
    } catch { setPromoError("Failed to validate promo code"); }
  }

  async function placeOrder() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, name: i.name, size: i.size, color: i.color, quantity: i.quantity, price: i.price })),
          customerName: form.fullName, customerEmail: form.email, customerPhone: form.phone,
          shippingAddress: { fullName: form.fullName, address: form.address, city: form.city, province: form.province, postalCode: form.postalCode, phone: form.phone },
          paymentMethod: form.paymentMethod, promoCode: promoCode || undefined, notes: form.notes || undefined,
        }),
      });
      if (!res.ok) { const err = await res.json(); setError(err.error || "Failed to place order"); return; }
      const data = await res.json();
      clearCart();
      setOrderResult({ orderNumber: data.order.orderNumber, paymentInstructions: data.payment?.instructions });
    } catch { setError("Failed to place order. Please try again."); }
    finally { setLoading(false); }
  }

  const provinces = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Gilgit-Baltistan", "Azad Kashmir"];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-12">
      <h1 className="font-heading text-2xl sm:text-3xl font-light text-varkaya-dark mb-6 sm:mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-12">
        <div className="lg:col-span-2 space-y-6 sm:space-y-8">
          {/* Steps indicator */}
          <div className="flex items-center gap-2 sm:gap-4 text-xs font-medium overflow-x-auto pb-2">
            {(["shipping", "payment", "confirm"] as const).map((s, i) => (
              <div key={s} className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${
                  step === s ? "bg-varkaya-primary text-white" : i < ["shipping", "payment", "confirm"].indexOf(step) ? "bg-varkaya-green text-white" : "bg-gray-200 text-gray-500"
                }`}>
                  {i < ["shipping", "payment", "confirm"].indexOf(step) ? "✓" : i + 1}
                </span>
                <span className={`uppercase tracking-wider ${step === s ? "text-varkaya-primary" : "text-gray-400"}`}>{s}</span>
                {i < 2 && <div className="w-6 sm:w-12 h-px bg-gray-200" />}
              </div>
            ))}
          </div>

          {/* Shipping */}
          {step === "shipping" && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light">Shipping Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-gray-500 mb-1">Full Name *</label>
                  <input type="text" value={form.fullName} onChange={(e) => { setForm({ ...form, fullName: e.target.value }); setFieldErrors((p) => ({ ...p, fullName: "" })); }} className={`w-full px-4 py-3 border text-sm focus:outline-none focus:border-varkaya-primary ${fieldErrors.fullName ? "border-red-300 bg-red-50/30" : "border-gray-200"}`} placeholder="Your full name" />
                  {fieldErrors.fullName && <p className="text-xs text-red-500 mt-1">{fieldErrors.fullName}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Email *</label>
                  <input type="email" value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setFieldErrors((p) => ({ ...p, email: "" })); }} className={`w-full px-4 py-3 border text-sm focus:outline-none focus:border-varkaya-primary ${fieldErrors.email ? "border-red-300 bg-red-50/30" : "border-gray-200"}`} placeholder="your@email.com" />
                  {fieldErrors.email && <p className="text-xs text-red-500 mt-1">{fieldErrors.email}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Phone *</label>
                  <input type="tel" value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setFieldErrors((p) => ({ ...p, phone: "" })); }} className={`w-full px-4 py-3 border text-sm focus:outline-none focus:border-varkaya-primary ${fieldErrors.phone ? "border-red-300 bg-red-50/30" : "border-gray-200"}`} placeholder="03XX-XXXXXXX" />
                  {fieldErrors.phone && <p className="text-xs text-red-500 mt-1">{fieldErrors.phone}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-gray-500 mb-1">Address *</label>
                  <input type="text" value={form.address} onChange={(e) => { setForm({ ...form, address: e.target.value }); setFieldErrors((p) => ({ ...p, address: "" })); }} className={`w-full px-4 py-3 border text-sm focus:outline-none focus:border-varkaya-primary ${fieldErrors.address ? "border-red-300 bg-red-50/30" : "border-gray-200"}`} placeholder="House #, Street, Area" />
                  {fieldErrors.address && <p className="text-xs text-red-500 mt-1">{fieldErrors.address}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">City *</label>
                  <input type="text" value={form.city} onChange={(e) => { setForm({ ...form, city: e.target.value }); setFieldErrors((p) => ({ ...p, city: "" })); }} className={`w-full px-4 py-3 border text-sm focus:outline-none focus:border-varkaya-primary ${fieldErrors.city ? "border-red-300 bg-red-50/30" : "border-gray-200"}`} placeholder="Lahore" />
                  {fieldErrors.city && <p className="text-xs text-red-500 mt-1">{fieldErrors.city}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Province</label>
                  <select value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary bg-white">
                    {provinces.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Postal Code (Optional)</label>
                  <input type="text" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="54000" />
                </div>
              </div>
              <button
                onClick={() => {
                  const errs: Record<string, string> = {};
                  if (!form.fullName.trim()) errs.fullName = "Full name is required";
                  if (!form.email.trim()) errs.email = "Email is required";
                  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Invalid email address";
                  if (!form.phone.trim()) errs.phone = "Phone number is required";
                  else if (!/^0[3]\d{2}-?\d{7}$/.test(form.phone.replace(/\s/g, ""))) errs.phone = "Enter a valid Pakistani phone (03XX-XXXXXXX)";
                  if (!form.address.trim()) errs.address = "Address is required";
                  if (!form.city.trim()) errs.city = "City is required";
                  setFieldErrors(errs);
                  if (Object.keys(errs).length === 0) setStep("payment");
                }}
                className="w-full py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90"
              >
                Continue to Payment
              </button>
            </div>
          )}

          {/* Payment */}
          {step === "payment" && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light">Payment Method</h2>
              <div className="space-y-3">
                {[
                  { id: "cod" as const, label: "Cash on Delivery", desc: "Pay when you receive your order", icon: "💵" },
                  { id: "jazzcash" as const, label: "JazzCash", desc: "Pay via JazzCash mobile wallet", icon: "📱" },
                  { id: "easypaisa" as const, label: "EasyPaisa", desc: "Pay via EasyPaisa mobile wallet", icon: "📱" },
                ].map((method) => (
                  <label
                    key={method.id}
                    className={`flex items-center gap-3 sm:gap-4 p-3 sm:p-4 border cursor-pointer transition-colors ${
                      form.paymentMethod === method.id ? "border-varkaya-primary bg-varkaya-primary/5" : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <input type="radio" name="payment" checked={form.paymentMethod === method.id} onChange={() => setForm({ ...form, paymentMethod: method.id })} className="accent-varkaya-primary flex-shrink-0" />
                    <span className="text-xl flex-shrink-0">{method.icon}</span>
                    <div>
                      <div className="text-sm font-medium text-varkaya-dark">{method.label}</div>
                      <div className="text-xs text-varkaya-text-light">{method.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Order Notes (Optional)</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary resize-none" placeholder="Special instructions for your order..." />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep("shipping")} className="px-4 sm:px-6 py-3.5 border border-gray-200 text-xs tracking-[0.1em] uppercase font-semibold hover:bg-gray-50">Back</button>
                <button onClick={() => setStep("confirm")} className="flex-1 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90">Review Order</button>
              </div>
            </div>
          )}

          {/* Confirm */}
          {step === "confirm" && (
            <div className="space-y-6">
              <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light">Review Your Order</h2>
              <div className="border border-gray-100 p-4 space-y-2 text-sm">
                <p><span className="text-varkaya-text-light">Ship to:</span> {form.fullName}</p>
                <p className="text-varkaya-text-light">{form.address}, {form.city}, {form.province} {form.postalCode}</p>
                <p><span className="text-varkaya-text-light">Phone:</span> {form.phone}</p>
                <p><span className="text-varkaya-text-light">Payment:</span> {form.paymentMethod === "cod" ? "Cash on Delivery" : form.paymentMethod === "jazzcash" ? "JazzCash" : "EasyPaisa"}</p>
              </div>
              {error && <div className="bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>}
              <div className="flex gap-3">
                <button onClick={() => setStep("payment")} className="px-4 sm:px-6 py-3.5 border border-gray-200 text-xs tracking-[0.1em] uppercase font-semibold hover:bg-gray-50">Back</button>
                <button onClick={placeOrder} disabled={loading} className="flex-1 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 disabled:opacity-50">
                  {loading ? "Placing Order..." : "Place Order"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary sidebar — shows on top on mobile */}
        <div className="order-first lg:order-last">
          <div className="bg-white border border-gray-100 p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="text-xs font-semibold tracking-wider uppercase text-varkaya-text-light mb-4">Order Summary</h2>
            <div className="space-y-3 mb-4">
              {items.map((item) => (
                <div key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-3 text-sm">
                  <div className="w-12 h-14 bg-gray-100 flex-shrink-0 overflow-hidden">
                    {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-varkaya-dark truncate">{item.name}</div>
                    <div className="text-[10px] text-gray-400">Qty: {item.quantity}{item.size && ` · ${item.size}`}{item.color && ` · ${item.color}`}{item.isCustomSize && <span className="ml-1 px-1 py-0.5 bg-amber-100 text-amber-700 rounded text-[9px]">Custom</span>}</div>
                  </div>
                  <span className="text-xs font-medium whitespace-nowrap">Rs. {(item.price * item.quantity).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mb-4">
              <input type="text" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="Promo code" className="flex-1 px-3 py-2 border border-gray-200 text-xs focus:outline-none focus:border-varkaya-primary min-w-0" />
              <button onClick={applyPromo} className="px-3 py-2 bg-gray-100 text-xs hover:bg-gray-200 flex-shrink-0">Apply</button>
            </div>
            {promoError && <p className="text-xs text-red-500 mb-2">{promoError}</p>}
            <div className="space-y-2 text-sm border-t border-gray-100 pt-4">
              <div className="flex justify-between"><span className="text-varkaya-text-light">Subtotal</span><span>Rs. {subtotal.toLocaleString()}</span></div>
              {discount > 0 && <div className="flex justify-between text-varkaya-green"><span>Discount</span><span>-Rs. {discount.toLocaleString()}</span></div>}
              <div className="flex justify-between"><span className="text-varkaya-text-light">Shipping</span><span>{shippingCost === 0 ? <span className="text-varkaya-green">Free</span> : `Rs. ${shippingCost}`}</span></div>
              <div className="flex justify-between font-semibold border-t border-gray-100 pt-2"><span>Total</span><span>Rs. {total.toLocaleString()}</span></div>
              {hasCustomSize && (
                <div className="bg-amber-50 border border-amber-200 rounded p-3 mt-3 space-y-1.5">
                  <p className="text-xs font-semibold text-amber-800">50% Advance Payment Required</p>
                  <p className="text-[10px] text-amber-700">Custom-sized items require 50% advance. Remaining balance due on delivery.</p>
                  <div className="flex justify-between text-xs font-semibold text-amber-900 pt-1 border-t border-amber-200">
                    <span>Advance Due Now</span>
                    <span>Rs. {(total - Math.round(customSizeSubtotal / 2)).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-amber-700">
                    <span>Balance on Delivery</span>
                    <span>Rs. {Math.round(customSizeSubtotal / 2).toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
