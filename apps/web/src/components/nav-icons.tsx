"use client";

import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { MiniCart } from "./mini-cart";
import { MiniWishlist } from "./mini-wishlist";

export function NavIcons() {
  const { itemCount, miniCartOpen, setMiniCartOpen, miniWishlistOpen, setMiniWishlistOpen } = useCart();
  const { customer } = useAuth();

  return (
    <>
      <div className="flex items-center gap-5">
        <Link href="/search" className="text-varkaya-dark hover:opacity-70">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/></svg>
        </Link>
        <Link href={customer ? "/account" : "/login"} className="text-varkaya-dark hover:opacity-70">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        </Link>
        <button onClick={() => setMiniWishlistOpen(true)} className="text-varkaya-dark hover:opacity-70">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
        <button onClick={() => setMiniCartOpen(true)} className="text-varkaya-dark hover:opacity-70 relative">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          {itemCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-varkaya-primary text-white text-[9px] flex items-center justify-center rounded-full font-medium">
              {itemCount > 9 ? "9+" : itemCount}
            </span>
          )}
        </button>
      </div>

      <MiniCart open={miniCartOpen} onClose={() => setMiniCartOpen(false)} />
      <MiniWishlist open={miniWishlistOpen} onClose={() => setMiniWishlistOpen(false)} />
    </>
  );
}
