"use client";

import { Heart, Sparkles } from "lucide-react";
import Link from "next/link";
import { discountPercent, formatPrice, imageUrl } from "@/lib/format";
import type { ProductSummary } from "@/lib/types";
import { useWishlist } from "@/lib/wishlist-context";

export function ProductCard({ product }: { product: ProductSummary }) {
  const { has, toggle } = useWishlist();
  const wishlisted = has(product.id);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const image = imageUrl(product.images[0]?.url, 600);
  const colors = [...new Map((product.variants ?? []).filter((v) => v.color && v.colorHex).map((v) => [v.color!, v.colorHex!])).entries()];
  // Older API versions do not send the stock, so only a known empty stock counts as sold out.
  const soldOut = !!product.variants && product.variants.every((v) => v.stock === 0);

  return (
    <article className="group relative border border-gray-100 rounded-lg overflow-hidden bg-white hover:shadow-lg hover:shadow-black/[0.06] transition-shadow duration-300 h-full flex flex-col">
      <div className="relative aspect-[3/4] bg-gray-50 overflow-hidden">
        {image ? (
          <img src={image} alt={product.name} loading="lazy" className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${soldOut ? "opacity-60" : ""}`} />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">No image</div>
        )}
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {soldOut && <span className="px-2 py-0.5 bg-white text-varkaya-dark text-[11px] font-semibold rounded shadow-sm">Sold out</span>}
          {discount && !soldOut && <span className="px-2 py-0.5 bg-varkaya-green text-white text-[11px] font-semibold rounded shadow-sm">{discount}% off</span>}
          {product.aiTryOnEnabled && <span className="px-2 py-0.5 bg-varkaya-dark/90 text-varkaya-cream text-[11px] rounded shadow-sm flex items-center gap-1"><Sparkles size={10} />Try-on</span>}
        </div>
      </div>

      <div className="px-3 py-3 sm:px-4 flex flex-col flex-1">
        {colors.length > 0 && (
          <div className="flex items-center gap-1 mb-2">
            {colors.slice(0, 5).map(([color, hex]) => <span key={color} className="w-3.5 h-3.5 rounded-full border border-gray-300" style={{ background: hex }} title={color} />)}
            {colors.length > 5 && <span className="text-[11px] text-varkaya-text-light">+{colors.length - 5}</span>}
          </div>
        )}
        <h3 className="text-[13px] sm:text-sm font-medium text-varkaya-dark leading-snug line-clamp-2 group-hover:text-varkaya-primary transition-colors">
          {/* The link covers the whole card, while the heart button stays a separate control. */}
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">{product.name}</Link>
        </h3>
        {product.designer && <p className="text-xs text-varkaya-text-light mt-0.5 truncate">by {product.designer.name}</p>}
        <div className="flex items-baseline flex-wrap gap-x-2 mt-auto pt-2">
          <span className="text-sm sm:text-[15px] font-bold text-varkaya-dark">{formatPrice(product.price)}</span>
          {discount && <span className="text-xs text-varkaya-text-light line-through">{formatPrice(product.compareAtPrice!)}</span>}
        </div>
      </div>

      <button
        onClick={() => toggle(product.id)}
        aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        aria-pressed={wishlisted}
        className={`absolute z-10 top-1.5 right-1.5 w-9 h-9 rounded-full flex items-center justify-center shadow-sm bg-white/90 transition-colors ${wishlisted ? "text-red-600" : "text-gray-600 hover:text-varkaya-primary"}`}
      >
        <Heart size={16} fill={wishlisted ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
