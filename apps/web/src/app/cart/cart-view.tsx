"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { BagSuggestions } from "@/components/bag-suggestions";
import { CartLine } from "@/components/cart-line";
import { cartIssue, itemKey, useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";

export function CartView({ freeAbove, shippingFrom }: { freeAbove: number | null; shippingFrom: number | null }) {
  const { items, ready, subtotal, itemCount, refresh } = useCart();

  useEffect(() => { if (ready) void refresh(); }, [ready, refresh]);

  if (!ready) return <div className="py-32 text-center text-sm text-varkaya-text-light">Loading…</div>;
  if (items.length === 0) {
    return (
      <div className="px-4 py-24 text-center">
        <ShoppingBag size={56} strokeWidth={0.75} className="mx-auto mb-5 text-varkaya-text-light" />
        <h1 className="font-heading text-3xl font-normal mb-3">Your bag is empty</h1>
        <p className="text-sm text-varkaya-text-light mb-8">Items you add will wait for you here.</p>
        <Link href="/products" className="btn-primary">Shop all</Link>
      </div>
    );
  }

  const blocked = items.some(cartIssue);
  const missing = freeAbove !== null ? freeAbove - subtotal : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <h1 className="font-heading text-3xl sm:text-4xl font-normal mb-6">Your bag ({itemCount})</h1>
      <div className="grid lg:grid-cols-3 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-2 divide-y divide-varkaya-primary/10 border-y border-varkaya-primary/10">
          {items.map((item) => <CartLine key={itemKey(item)} item={item} />)}
        </div>
        <div className="bg-white border border-gray-100 p-6 lg:sticky lg:top-24">
          <dl className="text-sm space-y-2 mb-3">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            {shippingFrom !== null && <div className="flex justify-between"><dt>Standard delivery</dt><dd>{freeAbove !== null && missing <= 0 ? "Free" : formatPrice(shippingFrom)}</dd></div>}
            {shippingFrom !== null && <div className="flex justify-between font-medium text-base text-varkaya-dark border-t border-varkaya-dark/10 pt-3"><dt>Estimated total</dt><dd>{formatPrice(subtotal + (freeAbove !== null && missing <= 0 ? 0 : shippingFrom))}</dd></div>}
          </dl>
          <p className="text-xs text-varkaya-text-light mb-6">
            {freeAbove === null ? "Delivery is added at checkout." : missing > 0 ? `Add ${formatPrice(missing)} more for free standard delivery.` : "You get free standard delivery."} Discount codes are entered at checkout.
          </p>
          {blocked ? <button disabled className="btn-primary w-full">Fix the items marked in red</button> : <Link href="/checkout" className="btn-primary w-full">Checkout</Link>}
          <Link href="/products" className="block text-center mt-4 text-sm text-varkaya-primary hover:underline">Continue shopping</Link>
        </div>
      </div>
      <BagSuggestions />
    </div>
  );
}
