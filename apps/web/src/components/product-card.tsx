"use client";

import { Heart, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { request } from "@/lib/client-api";
import { discountPercent, formatPrice } from "@/lib/format";
import { cartItem, isComingSoon, isSoldOut, type Product, sizesIn, type Variant } from "@/lib/product";
import { blockOf, isDark } from "@/lib/standard-clothes";
import type { ProductSummary } from "@/lib/types";
import { useAddToCart } from "@/lib/use-add-to-cart";
import { useWishlist } from "@/lib/wishlist-context";
import { ProductPicture } from "./product-picture";
import { useToast } from "./toast";

export function ProductCard({ product }: { product: ProductSummary }) {
  const { has, toggle } = useWishlist();
  const { add } = useAddToCart();
  const { toast } = useToast();
  const card = useRef<HTMLElement>(null);
  const [options, setOptions] = useState<{ product: Product; variants: Variant[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const wishlisted = has(product.id);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const colors = [...new Map((product.variants ?? []).filter((v) => v.color && v.colorHex).map((v) => [v.color!, v.colorHex!])).entries()];
  const soon = isComingSoon(product);
  const soldOut = isSoldOut(product);
  const note = soon ? "Coming soon" : soldOut ? "Sold out" : discount ? `${discount}% off` : "";

  function put(full: Product, variant: Variant) {
    setOptions(null);
    void add([cartItem(full, variant)], card.current);
  }

  /** The list does not know which sizes are left, so they are asked for when someone wants to buy. */
  async function choose() {
    setLoading(true);
    try {
      const full = await request<Product>(`/api/products/${encodeURIComponent(product.slug)}`);
      const variants = sizesIn(full, null);
      if (!variants.length) toast(`${product.name} is sold out`, "error");
      else if (variants.length === 1) put(full, variants[0]);
      else setOptions({ product: full, variants });
    } catch {
      toast("The sizes could not be loaded. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <article ref={card} className="group relative min-w-0">
      <Link href={`/products/${product.slug}`} tabIndex={-1} aria-hidden="true" className="block"><ProductPicture product={product} alt="" className={`aspect-[3/4] ${soldOut && !soon ? "opacity-60" : ""}`} /></Link>
      {note && <span className="absolute top-0 left-0 px-3 py-1.5 bg-varkaya-cream text-sm">{note}</span>}
      <button
        type="button" onClick={() => toggle(product.id)} aria-pressed={wishlisted} aria-label={wishlisted ? `Remove ${product.name} from the wishlist` : `Save ${product.name}`}
        className={`absolute right-1 top-1 w-11 h-11 flex items-center justify-center ${isDark(blockOf(product)) ? "text-white" : "text-varkaya-dark"}`}
      ><Heart size={22} strokeWidth={1.5} fill={wishlisted ? "currentColor" : "none"} /></button>

      <div className="grid grid-cols-[1fr_auto] gap-2 pt-3">
        <div className="min-w-0 sm:text-lg leading-[1.3]">
          <h3 className="font-medium"><Link href={`/products/${product.slug}`} className="hover:underline underline-offset-4 decoration-1">{product.name}</Link></h3>
          <p>{formatPrice(product.price)}{discount && <s className="ml-2 text-varkaya-text-light text-base">{formatPrice(product.compareAtPrice!)}</s>}</p>
          {colors.length > 1 && <p className="flex items-center gap-1.5 mt-2" aria-label={`${colors.length} colours`}>{colors.slice(0, 6).map(([color, hex]) => <span key={color} title={color} className="w-4 h-4 rounded-full border border-black/25" style={{ background: hex }} />)}</p>}
        </div>
        {!soon && !soldOut && !options && <button type="button" onClick={choose} disabled={loading} aria-label={`Add ${product.name} to cart`} className="w-12 h-12 flex items-center justify-center bg-varkaya-dark text-white hover:opacity-85 disabled:opacity-60"><ShoppingBag size={21} strokeWidth={1.5} /></button>}
      </div>
      {options && (
        <div role="group" aria-label={`Size of ${product.name}`} className="flex flex-wrap gap-1 pt-2.5">
          {options.variants.map((v) => <button key={v.id} type="button" onClick={() => put(options.product, v)} className="flex-1 min-w-11 min-h-11 px-2 border border-varkaya-dark font-medium text-[15px] hover:bg-varkaya-dark hover:text-white">{[v.size, colors.length > 1 && v.color].filter(Boolean).join(", ") || "Add"}</button>)}
        </div>
      )}
    </article>
  );
}
