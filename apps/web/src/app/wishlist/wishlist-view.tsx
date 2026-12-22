"use client";

import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ProductGrid } from "@/components/product-grid";
import { useAuth } from "@/lib/auth-context";
import { useWishlist } from "@/lib/wishlist-context";

export function WishlistView() {
  const { customer, loading: authLoading } = useAuth();
  const { products, loading, error } = useWishlist();

  let content;
  if (!authLoading && !customer) content = <Message text="Sign in to save the pieces you love." href="/login?next=/wishlist" action="Sign in" />;
  else if (error) content = <p role="alert" className="text-center text-sm text-red-600">{error}</p>;
  else if (authLoading || loading) content = <p className="text-center text-sm text-varkaya-text-light">Loading…</p>;
  else if (products.length === 0) content = <Message text="Tap the heart on a product to save it here." href="/products" action="Shop all products" />;
  else content = <ProductGrid products={products} />;

  return <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16"><PageHeader title="Wishlist" />{content}</div>;
}

function Message({ text, href, action }: { text: string; href: string; action: string }) {
  return <div className="text-center"><p className="text-sm text-varkaya-text-light mb-6">{text}</p><Link href={href} className="btn-primary">{action}</Link></div>;
}
