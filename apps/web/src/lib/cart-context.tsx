"use client";

import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from "react";
import { useAuth } from "./auth-context";

export interface CartItem {
  productId: string;
  variantId?: string;
  name: string;
  slug: string;
  price: number;
  image: string;
  size?: string;
  color?: string;
  quantity: number;
  designer?: string;
  customSize?: string;
  isCustomSize?: boolean;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (productId: string, size?: string, color?: string) => void;
  updateQuantity: (productId: string, quantity: number, size?: string, color?: string) => void;
  clearCart: () => void;
  itemCount: number;
  subtotal: number;
  miniCartOpen: boolean;
  setMiniCartOpen: (open: boolean) => void;
  miniWishlistOpen: boolean;
  setMiniWishlistOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | null>(null);

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [miniCartOpen, setMiniCartOpen] = useState(false);
  const [miniWishlistOpen, setMiniWishlistOpen] = useState(false);
  const { token } = useAuth();
  const prevToken = useRef<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("varkaya-cart");
    if (stored) {
      try { setItems(JSON.parse(stored)); } catch {}
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("varkaya-cart", JSON.stringify(items));
    }
  }, [items, loaded]);

  useEffect(() => {
    if (!loaded) return;
    if (token && !prevToken.current) {
      fetch(`${API_URL}/api/cart/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ items }),
      }).catch(() => {});
    }
    prevToken.current = token;
  }, [token, loaded]);

  const addItem = useCallback((item: Omit<CartItem, "quantity">) => {
    setItems((prev) => {
      const existing = prev.find(
        (i) => i.productId === item.productId && i.size === item.size && i.color === item.color
      );
      if (existing) {
        return prev.map((i) =>
          i === existing ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    setMiniCartOpen(true);
  }, []);

  function removeItem(productId: string, size?: string, color?: string) {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && i.size === size && i.color === color)
      )
    );
  }

  function updateQuantity(productId: string, quantity: number, size?: string, color?: string) {
    if (quantity <= 0) {
      removeItem(productId, size, color);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.size === size && i.color === color
          ? { ...i, quantity }
          : i
      )
    );
  }

  function clearCart() {
    setItems([]);
  }

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{
      items, addItem, removeItem, updateQuantity, clearCart,
      itemCount, subtotal,
      miniCartOpen, setMiniCartOpen,
      miniWishlistOpen, setMiniWishlistOpen,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
