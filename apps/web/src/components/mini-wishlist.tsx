"use client";

import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface WishlistProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  images: { url: string }[];
  designer: { name: string } | null;
}

interface WishlistEntry {
  id: string;
  productId: string;
  product: WishlistProduct;
}

function MiniWishlistPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { token } = useAuth();
  const { addItem, setMiniCartOpen } = useCart();
  const [items, setItems] = useState<WishlistEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const loadWishlist = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/checkout/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      }
    } catch {}
    setLoading(false);
  }, [token]);

  useEffect(() => {
    if (open && token) loadWishlist();
  }, [open, token, loadWishlist]);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  async function removeFromWishlist(productId: string) {
    await fetch(`${API_URL}/api/checkout/wishlist/${productId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }

  function moveToCart(product: WishlistProduct) {
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      image: product.images[0]?.url || "",
      designer: product.designer?.name,
    });
    removeFromWishlist(product.id);
    onClose();
    setTimeout(() => setMiniCartOpen(true), 300);
  }

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/40 z-[60] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
      />

      <div
        className={`fixed top-0 right-0 h-full w-[400px] max-w-[90vw] bg-white z-[70] shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-heading text-lg font-light text-varkaya-dark">
            Wishlist <span className="text-sm text-gray-400 font-body">({items.length})</span>
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {!token ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <p className="text-sm text-gray-400 mb-3">Sign in to view your wishlist</p>
              <Link href="/login" onClick={onClose} className="text-xs text-varkaya-primary hover:underline">Sign In</Link>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center h-full text-sm text-gray-400">Loading...</div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-gray-200 mb-4">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              <p className="text-sm text-gray-400 mb-1">Your wishlist is empty</p>
              <button onClick={onClose} className="text-xs text-varkaya-primary hover:underline mt-2">Browse products</button>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {items.map((entry) => {
                const p = entry.product;
                return (
                  <div key={entry.id} className="flex gap-4 px-6 py-4">
                    <Link href={`/products/${p.slug}`} onClick={onClose} className="w-16 h-20 bg-gray-100 flex-shrink-0 overflow-hidden">
                      {p.images[0] ? (
                        <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300 text-[10px]">No img</div>
                      )}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link href={`/products/${p.slug}`} onClick={onClose} className="text-sm font-medium text-varkaya-dark hover:text-varkaya-primary block truncate">
                        {p.name}
                      </Link>
                      {p.designer && <p className="text-[10px] text-gray-400 mt-0.5">{p.designer.name}</p>}
                      <p className="text-sm font-semibold mt-1">Rs. {Number(p.price).toLocaleString()}</p>
                      <button
                        onClick={() => moveToCart(p)}
                        className="mt-2 text-[10px] tracking-wider uppercase text-varkaya-primary hover:underline font-medium"
                      >
                        Move to Cart
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromWishlist(p.id)}
                      className="p-1 self-start hover:bg-red-50 rounded transition-colors"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-300 hover:text-red-400"><path d="M18 6L6 18M6 6l12 12"/></svg>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-gray-100 px-6 py-4">
            <Link
              href="/wishlist"
              onClick={onClose}
              className="block w-full py-3 border border-varkaya-primary text-varkaya-primary text-xs tracking-[0.1em] uppercase font-semibold text-center hover:bg-varkaya-primary hover:text-white transition-colors"
            >
              View Full Wishlist
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

export function MiniWishlist({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!mounted) return null;

  return createPortal(
    <MiniWishlistPanel open={open} onClose={onClose} />,
    document.body
  );
}
