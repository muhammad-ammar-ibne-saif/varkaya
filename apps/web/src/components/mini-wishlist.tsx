"use client";

import { Heart, X } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { formatPrice, imageUrl } from "@/lib/format";
import { useWishlist } from "@/lib/wishlist-context";
import { Drawer } from "./drawer";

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
          <Heart size={48} strokeWidth={1} className="text-gray-300 mb-4" />
          <p className="text-sm text-varkaya-text-light mb-3">{message}</p>
          {!token ? <Link href="/login" onClick={close} className="btn-primary">Sign in</Link> : !loading && <Link href="/products" onClick={close} className="text-sm text-varkaya-primary hover:underline">Browse products</Link>}
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto divide-y divide-gray-100 px-6">
            {products.map((p) => (
              <div key={p.id} className="flex gap-4 py-4">
                <Link href={`/products/${p.slug}`} onClick={close} className="w-16 h-20 bg-gray-100 flex-shrink-0 overflow-hidden" tabIndex={-1} aria-hidden="true">
                  {p.images[0] && <img src={imageUrl(p.images[0].url, 200)} alt="" className="w-full h-full object-cover" />}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${p.slug}`} onClick={close} className="text-sm font-medium text-varkaya-dark hover:text-varkaya-primary line-clamp-2">{p.name}</Link>
                  <p className="text-sm font-semibold mt-1">{formatPrice(p.price)}</p>
                  <Link href={`/products/${p.slug}`} onClick={close} className="text-xs text-varkaya-primary hover:underline">Choose size</Link>
                </div>
                <button onClick={() => toggle(p.id)} aria-label={`Remove ${p.name} from wishlist`} className="p-2 self-start text-gray-500 hover:text-red-600"><X size={16} /></button>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 px-6 py-4">
            <Link href="/wishlist" onClick={close} className="btn-outline w-full">View full wishlist</Link>
          </div>
        </>
      )}
    </Drawer>
  );
}
