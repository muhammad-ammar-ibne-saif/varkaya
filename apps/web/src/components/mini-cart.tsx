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
    <Drawer open={miniCartOpen} onClose={close} title={`Your cart (${itemCount})`}>
      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <ShoppingBag size={48} strokeWidth={1} className="mb-4" />
          <p className="text-lg mb-4">Your cart is empty</p>
          <Link href="/products" onClick={close} className="btn-primary">Shop all</Link>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto divide-y divide-varkaya-dark/20 px-6">
            {items.map((item) => <CartLine key={itemKey(item)} item={item} onNavigate={close} />)}
          </div>
          <div className="border-t border-varkaya-dark/20 px-6 py-4 space-y-3">
            <div className="flex justify-between text-lg">
              <span className="text-varkaya-text-light">Subtotal</span>
              <span className="font-medium">{formatPrice(subtotal)}</span>
            </div>
            <p className="text-varkaya-text-light">Delivery is added at checkout</p>
            <Link href="/checkout" onClick={close} className="btn-primary w-full">Checkout</Link>
            <Link href="/cart" onClick={close} className="btn-outline w-full">View cart</Link>
          </div>
        </>
      )}
    </Drawer>
  );
}
