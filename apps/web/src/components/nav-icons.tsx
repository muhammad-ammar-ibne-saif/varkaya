"use client";

import { Heart, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { MiniCart } from "./mini-cart";
import { MiniWishlist } from "./mini-wishlist";
import { SearchBar } from "./search-bar";

export function NavIcons({ searchTags }: { searchTags: string[] }) {
  const { itemCount, landing, setMiniCartOpen, setMiniWishlistOpen } = useCart();
  const { customer } = useAuth();
  const count = itemCount - landing;
  const icon = "w-11 h-11 flex items-center justify-center hover:opacity-70";

  return (
    <>
      <div className="flex items-center justify-self-end -mr-2.5">
        <div className="hidden lg:block w-[210px] xl:w-[280px] mr-2"><SearchBar tags={searchTags} /></div>
        <Link href={customer ? "/account" : "/login"} aria-label={customer ? "My account" : "Sign in"} className={`${icon} !hidden sm:!flex`}><User size={22} strokeWidth={1.5} /></Link>
        <button onClick={() => setMiniWishlistOpen(true)} aria-label="Wishlist" className={icon}><Heart size={22} strokeWidth={1.5} /></button>
        <button data-cart onClick={() => setMiniCartOpen(true)} aria-label={`Cart, ${count} ${count === 1 ? "piece" : "pieces"}`} className={`${icon} relative`}>
          <ShoppingBag size={22} strokeWidth={1.5} />
          {count > 0 && (
            <span className="absolute top-0.5 right-0 min-w-5 h-5 px-1 bg-varkaya-primary text-white ring-1 ring-white/70 text-xs flex items-center justify-center rounded-full font-semibold">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </button>
      </div>
      <MiniCart />
      <MiniWishlist />
    </>
  );
}
