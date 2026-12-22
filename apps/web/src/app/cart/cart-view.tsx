"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { CartLine } from "@/components/cart-line";
import { cartIssue, itemKey, useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";

export function CartView({ freeAbove }: { freeAbove: number | null }) {
  const { items, ready, subtotal, itemCount, refresh } = useCart();

  useEffect(() => { if (ready) void refresh(); }, [ready, refresh]);

  if (!ready) return <div className="py-32 text-center text-sm text-varkaya-text-light">Loading…</div>;
  if (items.length === 0) {
    return (
      <div className="px-4 py-24 text-center">
        <ShoppingBag size={56} strokeWidth={0.75} className="mx-auto mb-5 text-varkaya-text-light" />
        <h1 className="font-heading text-3xl font-light mb-3">Your cart is empty</h1>
        <p className="text-sm text-varkaya-text-light mb-8">Items you add will wait for you here.</p>
        <Link href="/products" className="btn-primary">Shop all products</Link>
      </div>
    );
  }

  const blocked = items.some(cartIssue);
  const missing = freeAbove !== null ? freeAbove - subtotal : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <h1 className="font-heading text-3xl sm:text-4xl font-light mb-6">Shopping cart ({itemCount})</h1>
      <div className="grid lg:grid-cols-3 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-2 divide-y divide-varkaya-primary/10 border-y border-varkaya-primary/10">
          {items.map((item) => <CartLine key={itemKey(item)} item={item} />)}
        </div>
        <div className="bg-white border border-gray-100 p-6 lg:sticky lg:top-24">
          <div className="flex justify-between font-semibold mb-2"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
          <p className="text-xs text-varkaya-text-light mb-6">
            {freeAbove === null ? "Delivery is added at checkout." : missing > 0 ? `Add ${formatPrice(missing)} more for free standard delivery.` : "You get free standard delivery."}
          </p>
          {blocked ? <button disabled className="btn-primary w-full">Fix the items marked in red</button> : <Link href="/checkout" className="btn-primary w-full">Checkout</Link>}
          <Link href="/products" className="block text-center mt-4 text-sm text-varkaya-primary hover:underline">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
