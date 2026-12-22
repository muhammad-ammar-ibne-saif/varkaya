"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { useAuth } from "./auth-context";
import { errorMessage, request } from "./client-api";
import type { ProductSummary } from "./types";

interface WishlistContextType {
  products: ProductSummary[];
  loading: boolean;
  error: string;
  has: (productId: string) => boolean;
  toggle: (productId: string) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const { toast } = useToast();
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (current: string) => {
    try {
      const entries = await request<{ product: ProductSummary }[]>("/api/checkout/wishlist", { token: current });
      setProducts(entries.map((e) => e.product));
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) void load(token);
    else setProducts([]);
  }, [token, load]);

  async function toggle(productId: string) {
    if (!token) {
      toast("Sign in to save items to your wishlist", "info");
      return;
    }
    try {
      const { wishlisted } = await request<{ wishlisted: boolean }>(`/api/checkout/wishlist/${productId}`, { method: "POST", token });
      if (!wishlisted) setProducts((prev) => prev.filter((p) => p.id !== productId));
      else await load(token);
      toast(wishlisted ? "Added to wishlist" : "Removed from wishlist");
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  return (
    <WishlistContext.Provider value={{ products, loading, error, has: (id) => products.some((p) => p.id === id), toggle }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
