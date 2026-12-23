"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { itemKey, useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";
import { CartLine } from "./cart-line";
import { Drawer } from "./drawer";

export function MiniCart() {
  const { items, subtotal, itemCount, miniCartOpen, setMiniCartOpen } = useCart();
  const close = () => setMiniCartOpen(false);

  return (
    <Drawer open={miniCartOpen} onClose={close} title={`Your bag (${itemCount})`}>
      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <ShoppingBag size={48} strokeWidth={1} className="text-gray-300 mb-4" />
          <p className="text-sm text-varkaya-text-light mb-3">Your bag is empty</p>
          <Link href="/products" onClick={close} className="text-sm text-varkaya-primary hover:underline">Browse products</Link>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto divide-y divide-gray-100 px-6">
            {items.map((item) => <CartLine key={itemKey(item)} item={item} onNavigate={close} />)}
          </div>
          <div className="border-t border-gray-100 px-6 py-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-varkaya-text-light">Subtotal</span>
              <span className="font-semibold text-varkaya-dark">{formatPrice(subtotal)}</span>
            </div>
            <p className="text-xs text-varkaya-text-light">Delivery is added at checkout</p>
            <Link href="/checkout" onClick={close} className="btn-primary w-full">Checkout</Link>
            <Link href="/cart" onClick={close} className="btn-outline w-full">View bag</Link>
          </div>
        </>
      )}
    </Drawer>
  );
}
