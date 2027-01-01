"use client";

import { createContext, Dispatch, ReactNode, SetStateAction, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./auth-context";
import { request, RequestError } from "./client-api";

export const MAX_QUANTITY = 20;
const MAX_LINES = 50;
const CART_KEY = "varkaya-cart";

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
  customSize?: string;
  /** Known after a check with the shop. Not saved. */
  stock?: number;
  unavailable?: boolean;
}

/** Why this line cannot be ordered as it is, if there is a reason. */
export function cartIssue(item: CartItem): string | null {
  if (item.unavailable) return "No longer available. Please remove it.";
  if (item.stock === 0) return "Sold out. Please remove it.";
  if (item.stock !== undefined && item.quantity > item.stock) return `Only ${item.stock} left. Please lower the quantity.`;
  return null;
}

/** Two pieces with different measurements are different lines, even in the same colour. */
export const itemKey = (i: Pick<CartItem, "productId" | "size" | "color" | "customSize">) =>
  [i.productId, i.size, i.color, i.customSize].map((v) => v ?? "").join("|");

interface CartContextType {
  items: CartItem[];
  ready: boolean;
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  /** Updates prices and stock, which may have changed since the items were added. */
  refresh: () => Promise<void>;
  itemCount: number;
  /** Pieces still on their way to the cart icon, which are not counted there yet. */
  landing: number;
  setLanding: Dispatch<SetStateAction<number>>;
  subtotal: number;
  miniCartOpen: boolean;
  setMiniCartOpen: (open: boolean) => void;
  miniWishlistOpen: boolean;
  setMiniWishlistOpen: (open: boolean) => void;
}

interface LiveProduct {
  name: string;
  price: number | string;
  images: { url: string }[];
  variants: { id: string; size: string | null; color: string | null; stock: number }[];
}

const CartContext = createContext<CartContextType | null>(null);

const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);

/** Saved carts can come from an older version of the site, so nothing in them is taken for granted. */
function cleanItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw): CartItem[] => {
    const productId = text(raw?.productId);
    const name = text(raw?.name);
    const slug = text(raw?.slug);
    const price = Number(raw?.price);
    if (!productId || !name || !slug || !Number.isFinite(price)) return [];
    return [{
      productId, name, slug, price,
      variantId: text(raw.variantId),
      image: text(raw.image) ?? "",
      size: text(raw.size),
      color: text(raw.color),
      customSize: text(raw.customSize),
      quantity: Math.min(Math.max(Math.trunc(Number(raw.quantity)) || 1, 1), MAX_QUANTITY),
    }];
  }).slice(0, MAX_LINES);
}

function readSavedCart(): CartItem[] {
  try {
    return cleanItems(JSON.parse(localStorage.getItem(CART_KEY) ?? "[]"));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [syncedToken, setSyncedToken] = useState<string | null>(null);
  const [miniCartOpen, setMiniCartOpen] = useState(false);
  const [miniWishlistOpen, setMiniWishlistOpen] = useState(false);
  const [landing, setLanding] = useState(0);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    setItems(readSavedCart());
    setReady(true);
    // Keeps a second open tab from showing, and later saving, an old cart.
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) setItems(readSavedCart());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items, ready]);

  // After signing in with an empty cart, bring back the one saved in the account.
  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    request("/api/cart", { token })
      .then((saved) => {
        if (cancelled) return;
        if (itemsRef.current.length === 0) setItems(cleanItems(saved));
        setSyncedToken(token);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [ready, token]);

  useEffect(() => {
    if (!token || syncedToken !== token) return;
    const timer = setTimeout(() => {
      request("/api/cart/sync", { method: "POST", token, body: { items } }).catch(() => {});
    }, 1000);
    return () => clearTimeout(timer);
  }, [items, token, syncedToken]);

  const addItem = useCallback((item: Omit<CartItem, "quantity">) => {
    setItems((prev) => {
      const key = itemKey(item);
      if (prev.some((i) => itemKey(i) === key)) {
        return prev.map((i) => (itemKey(i) === key ? { ...i, ...item, quantity: Math.min(i.quantity + 1, MAX_QUANTITY) } : i));
      }
      return [...prev, { ...item, quantity: 1 }].slice(-MAX_LINES);
    });
  }, []);

  const removeItem = useCallback((key: string) => setItems((prev) => prev.filter((i) => itemKey(i) !== key)), []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      quantity < 1
        ? prev.filter((i) => itemKey(i) !== key)
        : prev.map((i) => (itemKey(i) === key ? { ...i, quantity: Math.min(quantity, MAX_QUANTITY) } : i))
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const refresh = useCallback(async () => {
    const slugs = [...new Set(itemsRef.current.map((i) => i.slug))];
    const found = new Map<string, LiveProduct | null>();
    await Promise.all(slugs.map(async (slug) => {
      try {
        found.set(slug, await request<LiveProduct>(`/api/products/${encodeURIComponent(slug)}`));
      } catch (err) {
        if (err instanceof RequestError && err.status === 404) found.set(slug, null);
      }
    }));
    setItems((prev) => prev.map((item) => {
      const product = found.get(item.slug);
      if (product === undefined) return item;
      if (product === null) return { ...item, unavailable: true };
      const current = { ...item, name: product.name, price: Number(product.price), image: product.images[0]?.url ?? item.image, unavailable: false };
      if (item.customSize) return current;
      const variant = product.variants.find((v) => v.id === item.variantId)
        ?? product.variants.find((v) => (v.size ?? undefined) === item.size && (v.color ?? undefined) === item.color);
      return variant ? { ...current, variantId: variant.id, stock: variant.stock } : { ...current, unavailable: true };
    }));
  }, []);

  return (
    <CartContext.Provider
      value={{
        items, ready, addItem, removeItem, updateQuantity, clearCart, refresh,
        landing, setLanding,
        itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
        subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
        miniCartOpen, setMiniCartOpen, miniWishlistOpen, setMiniWishlistOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
