"use client";

export const dynamic = "force-dynamic";

import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface WishlistProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  images: { url: string }[];
  variants: { id: string; size: string | null; stock: number }[];
  designer: { name: string } | null;
}

interface WishlistEntry {
  id: string;
  productId: string;
  product: WishlistProduct;
}

export default function WishlistPage() {
  const { customer, token, loading: authLoading } = useAuth();
  const { addItem } = useCart();
  const router = useRouter();
  const [items, setItems] = useState<WishlistEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !customer) {
      router.push("/login");
      return;
    }
    if (token) {
      fetch(`${API_URL}/api/checkout/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((data) => setItems(data))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [customer, token, authLoading, router]);

  async function removeFromWishlist(productId: string) {
    await fetch(`${API_URL}/api/checkout/wishlist/${productId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }

  function addToCart(product: WishlistProduct) {
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      image: product.images[0]?.url || "",
      designer: product.designer?.name,
    });
  }

  if (authLoading || loading) {
    return <div className="max-w-7xl mx-auto px-8 py-24 text-center text-sm text-gray-400">Loading...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      <h1 className="font-heading text-3xl font-light text-varkaya-dark mb-8">My Wishlist</h1>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mx-auto text-gray-300 mb-4">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <p className="text-sm text-gray-400 mb-4">Your wishlist is empty</p>
          <Link href="/products" className="text-sm text-varkaya-primary hover:underline">Browse products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-6">
          {items.map((entry) => {
            const product = entry.product;
            const inStock = product.variants.some((v) => v.stock > 0);
            return (
              <div key={entry.id} className="group">
                <Link href={`/products/${product.slug}`} className="block aspect-[3/4] bg-gray-100 overflow-hidden mb-3 relative">
                  {product.images[0] ? (
                    <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No image</div>
                  )}
                  <button
                    onClick={(e) => { e.preventDefault(); removeFromWishlist(product.id); }}
                    className="absolute top-3 right-3 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center hover:bg-red-50 transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#7B2332" stroke="#7B2332" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                  </button>
                </Link>
                <div className="text-xs text-varkaya-text-light mb-0.5">{product.designer?.name}</div>
                <Link href={`/products/${product.slug}`} className="text-sm font-medium text-varkaya-dark hover:text-varkaya-primary block mb-1">
                  {product.name}
                </Link>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm font-semibold">Rs. {Number(product.price).toLocaleString()}</span>
                  {product.compareAtPrice && (
                    <span className="text-xs text-gray-400 line-through">Rs. {Number(product.compareAtPrice).toLocaleString()}</span>
                  )}
                </div>
                <button
                  onClick={() => addToCart(product)}
                  disabled={!inStock}
                  className={`w-full py-2.5 text-xs tracking-wider uppercase font-medium transition-all ${
                    inStock ? "bg-varkaya-primary text-white hover:opacity-90" : "bg-gray-200 text-gray-400 cursor-not-allowed"
                  }`}
                >
                  {inStock ? "Add to Cart" : "Out of Stock"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
