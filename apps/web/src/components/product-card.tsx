"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/components/toast";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  image?: string;
  designer?: string | null;
  aiTryOnEnabled?: boolean;
  colors?: { color: string; hex: string }[];
}

export function ProductCard({ id, name, slug, price, compareAtPrice, image, designer, aiTryOnEnabled, colors }: ProductCardProps) {
  const { token } = useAuth();
  const { addItem } = useCart();
  const { toast } = useToast();
  const [wishlisted, setWishlisted] = useState(false);

  const discount = compareAtPrice && Number(compareAtPrice) > price
    ? Math.round(((Number(compareAtPrice) - price) / Number(compareAtPrice)) * 100)
    : null;

  const displayColors = (colors || []).slice(0, 4);
  const extraColors = (colors || []).length - displayColors.length;

  async function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!token) {
      toast("Sign in to add to wishlist", "info");
      return;
    }
    try {
      await fetch(`${API_URL}/api/checkout/wishlist/${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      setWishlisted(!wishlisted);
      toast(wishlisted ? "Removed from wishlist" : "Added to wishlist");
    } catch {
      toast("Failed to update wishlist", "error");
    }
  }

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    addItem({ productId: id, name, slug, price, image: image || "", designer: designer || undefined });
    toast("Added to cart");
  }

  return (
    <Link href={`/products/${slug}`} className="group block">
      <div className="border border-gray-100 rounded-lg overflow-hidden bg-white hover:shadow-lg hover:shadow-black/[0.06] transition-all duration-300 h-full flex flex-col">
        {/* Image */}
        <div className="relative aspect-[3/4] bg-gray-50 overflow-hidden">
          {image ? (
            <img src={image} alt={name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No image</div>
          )}

          {/* Badges */}
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 flex flex-col gap-1">
            {discount && (
              <span className="px-1.5 sm:px-2 py-0.5 bg-varkaya-green text-white text-[8px] sm:text-[10px] font-semibold rounded shadow-sm">
                {discount}% OFF
              </span>
            )}
            {aiTryOnEnabled && (
              <span className="px-1.5 sm:px-2 py-0.5 bg-varkaya-dark/90 text-varkaya-cream text-[8px] sm:text-[10px] font-medium rounded shadow-sm flex items-center gap-0.5">
                <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="hidden sm:block sm:w-[10px] sm:h-[10px]"><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 2v10l7-4"/></svg>
                AI Try-On
              </span>
            )}
          </div>

          {/* Wishlist */}
          <button
            onClick={handleWishlist}
            className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shadow-sm transition-all duration-200 ${
              wishlisted
                ? "bg-red-50 text-red-500 opacity-100"
                : "bg-white/90 text-gray-400 hover:text-varkaya-primary opacity-0 group-hover:opacity-100"
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill={wishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>

          {/* Quick Add on hover */}
          <div className="absolute bottom-0 left-0 right-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
            <button
              onClick={handleQuickAdd}
              className="w-full py-2 sm:py-2.5 bg-varkaya-primary/95 hover:bg-varkaya-primary text-white text-[9px] sm:text-[10px] tracking-[0.1em] uppercase font-semibold backdrop-blur-sm transition-colors"
            >
              Quick Add to Cart
            </button>
          </div>
        </div>

        {/* Info */}
        <div className="px-2.5 py-2.5 sm:px-3.5 sm:py-3 flex flex-col flex-1">
          {/* Color swatches */}
          {displayColors.length > 0 && (
            <div className="flex items-center gap-1 mb-1.5">
              {displayColors.map((c) => (
                <span
                  key={c.color}
                  className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-gray-200 flex-shrink-0"
                  style={{ background: c.hex }}
                  title={c.color}
                />
              ))}
              {extraColors > 0 && (
                <span className="text-[8px] sm:text-[9px] text-gray-400">+{extraColors}</span>
              )}
            </div>
          )}

          {/* Name */}
          <h3 className="text-[11px] sm:text-sm font-medium text-varkaya-dark leading-tight line-clamp-2 group-hover:text-varkaya-primary transition-colors">
            {name}
          </h3>
          {designer && (
            <p className="text-[9px] sm:text-[11px] text-varkaya-text-light mt-0.5 truncate">
              by {designer}
            </p>
          )}

          {/* Price */}
          <div className="flex items-baseline gap-1 sm:gap-1.5 mt-auto pt-2">
            <span className="text-xs sm:text-[15px] font-bold text-varkaya-dark">
              Rs. {price.toLocaleString()}
            </span>
            {compareAtPrice && Number(compareAtPrice) > price && (
              <span className="text-[9px] sm:text-[11px] text-gray-400 line-through">
                Rs. {Number(compareAtPrice).toLocaleString()}
              </span>
            )}
            {discount && (
              <span className="text-[8px] sm:text-[10px] text-varkaya-green font-semibold ml-auto">
                {discount}% off
              </span>
            )}
          </div>

          {/* Feature tags */}
          <div className="flex gap-1 mt-1.5 sm:mt-2 flex-wrap">
            <span className="px-1.5 py-[1px] bg-gray-50 border border-gray-100 text-[7px] sm:text-[9px] text-gray-500 rounded-sm">
              Free Delivery
            </span>
            {aiTryOnEnabled && (
              <span className="px-1.5 py-[1px] bg-varkaya-primary/5 border border-varkaya-primary/10 text-[7px] sm:text-[9px] text-varkaya-primary rounded-sm">
                Custom Size
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
