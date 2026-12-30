"use client";

import { Heart, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { MiniCart } from "./mini-cart";
import { MiniWishlist } from "./mini-wishlist";
import { SearchBar } from "./search-bar";

export function NavIcons({ searchTags }: { searchTags: string[] }) {
  const { itemCount, setMiniCartOpen, setMiniWishlistOpen } = useCart();
  const { customer } = useAuth();
  const icon = "p-2.5 text-varkaya-dark hover:opacity-70";

  return (
    <>
      <div className="flex items-center justify-self-end -mr-2.5">
        <SearchBar tags={searchTags} />
        <Link href={customer ? "/account" : "/login"} aria-label={customer ? "My account" : "Sign in"} className={`${icon} hidden sm:block`}><User size={19} strokeWidth={1.5} /></Link>
        <button onClick={() => setMiniWishlistOpen(true)} aria-label="Wishlist" className={`${icon} hidden sm:block`}><Heart size={19} strokeWidth={1.5} /></button>
        <button onClick={() => setMiniCartOpen(true)} aria-label={`Bag, ${itemCount} ${itemCount === 1 ? "item" : "items"}`} className={`${icon} relative`}>
          <ShoppingBag size={19} strokeWidth={1.5} />
          {itemCount > 0 && (
            <span className="absolute top-0.5 right-0 min-w-4 h-4 px-1 bg-varkaya-primary text-white text-[10px] flex items-center justify-center rounded-full font-medium">
              {itemCount > 99 ? "99+" : itemCount}
            </span>
          )}
        </button>
      </div>
      <MiniCart />
      <MiniWishlist />
    </>
  );
}
