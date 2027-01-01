"use client";

import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/toast";
import { type CartItem, useCart } from "./cart-context";
import { flyToCart } from "./fly-to-cart";
import { imageUrl } from "./format";

export type NewItem = Omit<CartItem, "quantity">;

/** Adds pieces to the cart and shows them going there. "added" is true for a moment afterwards. */
export function useAddToCart() {
  const { addItem, setLanding } = useCart();
  const { toast } = useToast();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function add(items: NewItem[], from?: Element | null) {
    if (!items.length) return;
    // Saved first, so nothing is lost when the visitor moves on. Only the number in the header waits for the bag.
    for (const item of items) addItem(item);
    setLanding((n) => n + items.length);
    try {
      await flyToCart(items.map((i) => imageUrl(i.image, 400) ?? ""), from);
    } finally {
      setLanding((n) => Math.max(0, n - items.length));
    }
    toast(items.length === 1 ? `${items[0].name} is in your cart` : `${items.length} pieces are in your cart`);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 2200);
  }

  return { add, added };
}
