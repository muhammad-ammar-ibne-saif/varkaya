"use client";

import { ReactNode } from "react";
import { ScrollMotion } from "@/components/scroll-motion";
import { ToastProvider } from "@/components/toast";
import { AuthProvider } from "@/lib/auth-context";
import { CartProvider } from "@/lib/cart-context";
import { WishlistProvider } from "@/lib/wishlist-context";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>{children}<ScrollMotion /></WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
