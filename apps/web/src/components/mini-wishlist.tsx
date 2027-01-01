"use client";

import { Heart, X } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";
import { useWishlist } from "@/lib/wishlist-context";
import { Drawer } from "./drawer";
import { ProductThumb } from "./product-picture";

export function MiniWishlist() {
  const { token } = useAuth();
  const { miniWishlistOpen, setMiniWishlistOpen } = useCart();
  const { products, loading, error, toggle } = useWishlist();
  const close = () => setMiniWishlistOpen(false);

  const message = !token ? "Sign in to see your wishlist" : error || (loading ? "Loading…" : products.length === 0 ? "Your wishlist is empty" : "");

  return (
    <Drawer open={miniWishlistOpen} onClose={close} title={`Wishlist (${products.length})`}>
      {message ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <Heart size={48} strokeWidth={1} className="mb-4" />
          <p className="text-lg mb-4">{message}</p>
          {!token ? <Link href="/login" onClick={close} className="btn-primary">Sign in</Link> : !loading && <Link href="/products" onClick={close} className="btn-primary">Shop all</Link>}
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto divide-y divide-varkaya-dark/20 px-6">
            {products.map((p) => (
              <div key={p.id} className="flex gap-4 py-4">
                <Link href={`/products/${p.slug}`} onClick={close} className="w-[72px] flex-shrink-0" tabIndex={-1} aria-hidden="true"><ProductThumb product={p} className="h-24" /></Link>
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${p.slug}`} onClick={close} className="font-medium hover:underline underline-offset-4">{p.name}</Link>
                  <p>{formatPrice(p.price)}</p>
                  <Link href={`/products/${p.slug}`} onClick={close} className="inline-block py-1.5 underline underline-offset-4">Choose a size</Link>
                </div>
                <button onClick={() => toggle(p.id)} aria-label={`Remove ${p.name} from wishlist`} className="w-11 h-11 flex items-center justify-center self-start hover:bg-black/5"><X size={20} strokeWidth={1.5} /></button>
              </div>
            ))}
          </div>
          <div className="border-t border-varkaya-dark/20 px-6 py-4">
            <Link href="/wishlist" onClick={close} className="btn-outline w-full">View full wishlist</Link>
          </div>
        </>
      )}
    </Drawer>
  );
}
