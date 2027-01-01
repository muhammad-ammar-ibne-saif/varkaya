"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BagSuggestions } from "@/components/bag-suggestions";
import { CartLine } from "@/components/cart-line";
import { Giant } from "@/components/stage";
import { cartIssue, itemKey, useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";

export function CartView({ freeAbove, shippingFrom }: { freeAbove: number | null; shippingFrom: number | null }) {
  const { items, ready, subtotal, itemCount, refresh } = useCart();

  useEffect(() => { if (ready) void refresh(); }, [ready, refresh]);

  if (!ready) return <div className="py-32 text-center text-sm text-varkaya-text-light">Loading…</div>;
  const top = (
    <div data-under-header="light" className="bg-block-stone text-varkaya-dark">
      <div className="max-w-[1680px] mx-auto px-3.5 lg:px-9 pt-[calc(var(--header-h)+1.25rem)] lg:pt-[calc(var(--header-h)+1.75rem)] pb-7 lg:pb-12"><Giant max={300}>Your cart</Giant></div>
    </div>
  );
  if (items.length === 0) {
    return (
      <>{top}<div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-12 lg:py-24"><h2 className="display">Nothing in here yet</h2><p className="mt-4 mb-7 text-[19px]">Pieces you add will wait for you here.</p><Link href="/products" className="btn-primary min-w-[260px]">Shop all</Link></div></>
    );
  }

  const blocked = items.some(cartIssue);
  const missing = freeAbove !== null ? freeAbove - subtotal : 0;
  const free = freeAbove !== null && missing <= 0;
  const row = "flex justify-between gap-3 py-1.5";

  return (
    <>
      {top}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)]">
        <div className="px-5 sm:px-8 lg:pl-12 lg:pr-16 py-3 lg:py-9 max-w-[1200px] w-full lg:ml-auto">
          <div className="divide-y divide-varkaya-dark/20 border-b border-varkaya-dark/20">{items.map((item) => <CartLine key={itemKey(item)} item={item} large />)}</div>
          <Link href="/products" className="inline-block py-5 text-lg underline underline-offset-4">Keep shopping</Link>
        </div>
        <aside className="bg-varkaya-dark text-white px-5 sm:px-8 lg:px-12 py-8 lg:py-12">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            {freeAbove !== null && freeAbove > 0 && (
              <><p aria-live="polite" className="text-lg mb-3">{free ? "You have free standard delivery." : `${formatPrice(missing)} more for free delivery.`}</p>
                <div aria-hidden="true" className="h-1.5 bg-white/20 mb-6"><div className="h-full bg-block-clay origin-left transition-transform duration-500" style={{ transform: `scaleX(${Math.min(1, subtotal / freeAbove)})` }} /></div></>
            )}
            <dl className="text-lg tabular-nums">
              <div className={row}><dt>{itemCount === 1 ? "1 piece" : `${itemCount} pieces`}</dt><dd>{formatPrice(subtotal)}</dd></div>
              {shippingFrom !== null && <div className={row}><dt>Standard delivery</dt><dd>{free ? "Free" : formatPrice(shippingFrom)}</dd></div>}
              <div className="flex justify-between gap-3 mt-3 pt-4 border-t border-white/35 text-[30px] font-medium tracking-[-0.03em]"><dt>Total</dt><dd>{formatPrice(subtotal + (free ? 0 : shippingFrom ?? 0))}</dd></div>
            </dl>
            {blocked ? <p role="alert" className="mt-6 p-4 bg-white text-red-800">Please fix the pieces with a note first.</p>
              : <Link href="/checkout" className="mt-6 flex items-center justify-center min-h-[66px] bg-white text-varkaya-dark text-lg font-medium hover:opacity-90">Checkout</Link>}
            <Link href={`/fitting-room?pieces=${[...new Set(items.map((i) => i.slug))].join(",")}`} className="line-button mt-2.5 hover:bg-white/10">See these on me</Link>
            <p className="mt-5 text-white/80">Discount codes are entered at checkout. Return it within 7 days if it is not right.</p>
          </div>
        </aside>
      </div>
      <BagSuggestions />
    </>
  );
}
