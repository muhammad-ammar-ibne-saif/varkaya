"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { discountPercent, formatPrice, imageUrl } from "@/lib/format";
import { isComingSoon, isSoldOut } from "@/lib/product";
import type { ProductSummary } from "@/lib/types";
import { useWishlist } from "@/lib/wishlist-context";

export function ProductCard({ product }: { product: ProductSummary }) {
  const { has, toggle } = useWishlist();
  const wishlisted = has(product.id);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const image = imageUrl(product.images[0]?.url, 700);
  const variants = product.variants ?? [];
  const colors = [...new Map(variants.filter((v) => v.color && v.colorHex).map((v) => [v.color!, v.colorHex!])).entries()];
  const sizes = new Set(variants.filter((v) => v.stock !== 0).flatMap((v) => v.size ?? [])).size;
  const soldOut = isSoldOut(product);

  return (
    <article className="group relative h-full flex flex-col">
      <div className="relative aspect-[3/4] bg-varkaya-gold/15 overflow-hidden">
        {image ? (
          <img src={image} alt={product.name} loading="lazy" className={`w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ${soldOut && !isComingSoon(product) ? "opacity-60" : ""}`} />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-varkaya-text-light text-xs">Photo coming soon</div>
        )}
        {(soldOut || discount) && <span className="absolute top-3 left-3 px-2 py-1 bg-varkaya-cream text-varkaya-dark text-[11px] tracking-wide">{isComingSoon(product) ? "Coming soon" : soldOut ? "Sold out" : `${discount}% off`}</span>}
      </div>

      <div className="pt-3 flex flex-col flex-1">
        <h3 className="text-sm text-varkaya-dark leading-snug line-clamp-2">
          {/* The link covers the whole card, while the heart button stays a separate control. */}
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 group-hover:underline underline-offset-4 decoration-1">{product.name}</Link>
        </h3>
        <div className="flex items-baseline flex-wrap gap-x-2 mt-1">
          <span className="text-sm text-varkaya-dark font-medium">{formatPrice(product.price)}</span>
          {discount && <span className="text-xs text-varkaya-text-light line-through">{formatPrice(product.compareAtPrice!)}</span>}
        </div>
        {(colors.length > 0 || sizes > 1) && (
          <div className="flex items-center gap-1.5 mt-2 text-xs text-varkaya-text-light">
            {colors.slice(0, 5).map(([color, hex]) => <span key={color} className="w-3 h-3 rounded-full border border-black/20" style={{ background: hex }} title={color} />)}
            {colors.length > 5 && <span>+{colors.length - 5}</span>}
            {sizes > 1 && <span>{colors.length > 0 && "· "}{sizes} sizes</span>}
          </div>
        )}
      </div>

      <button
        onClick={() => toggle(product.id)}
        aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        aria-pressed={wishlisted}
        className="absolute z-10 top-2 right-2 w-9 h-9 rounded-full bg-varkaya-cream/90 flex items-center justify-center text-varkaya-dark hover:bg-varkaya-cream"
      >
        <Heart size={16} strokeWidth={1.5} fill={wishlisted ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
