"use client";

import { useEffect, useState } from "react";
import { request } from "@/lib/client-api";
import { useCart } from "@/lib/cart-context";
import { isSoldOut } from "@/lib/product";
import type { ProductSummary } from "@/lib/types";
import { ProductGrid } from "./product-grid";

/** Pieces that go with what was added to the bag last. */
export function BagSuggestions() {
  const { items } = useCart();
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const last = items[items.length - 1]?.productId;

  useEffect(() => {
    if (!last) return;
    let stale = false;
    request<{ recommendations: ProductSummary[] }>(`/api/ai/recommendations/${encodeURIComponent(last)}`)
      .then((r) => { if (!stale) setProducts(r.recommendations); })
      .catch(() => {});
    return () => { stale = true; };
  }, [last]);

  const shown = products.filter((p) => !isSoldOut(p) && !items.some((i) => i.productId === p.id)).slice(0, 4);
  if (shown.length === 0) return null;
  return (
    <section className="mt-20 border-t border-varkaya-dark/10 pt-14">
      <h2 className="font-heading text-4xl font-normal text-center mb-10">Complete your look</h2>
      <ProductGrid products={shown} />
    </section>
  );
}
