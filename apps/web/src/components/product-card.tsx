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
}

export function ProductCard({ id, name, slug, price, compareAtPrice, image, designer }: ProductCardProps) {
  const { token } = useAuth();
  const { addItem } = useCart();
  const { toast } = useToast();
  const [wishlisted, setWishlisted] = useState(false);
  const [hovered, setHovered] = useState(false);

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
    addItem({ productId: id, name, slug, price, image: image || "" });
  }

  return (
    <Link
      href={`/products/${slug}`}
      className="group relative block"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative aspect-[3/4] bg-gray-100 mb-4 overflow-hidden">
        {image ? (
          <img src={image} alt={name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No image</div>
        )}

        {/* Wishlist heart */}
        <button
          onClick={handleWishlist}
          className={`absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full transition-all ${
            wishlisted
              ? "bg-red-50 text-red-500 opacity-100"
              : "bg-white/80 text-gray-400 hover:text-varkaya-primary"
          } ${hovered || wishlisted ? "opacity-100" : "opacity-0"}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill={wishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>

        {/* Quick add button */}
        <div className={`absolute bottom-0 left-0 right-0 transition-all duration-300 ${hovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
          <button
            onClick={handleQuickAdd}
            className="w-full py-2.5 bg-varkaya-dark/90 text-white text-[10px] tracking-[0.1em] uppercase font-medium hover:bg-varkaya-dark transition-colors"
          >
            Quick Add
          </button>
        </div>

        {/* Discount badge */}
        {compareAtPrice && Number(compareAtPrice) > price && (
          <span className="absolute top-3 left-3 px-2 py-0.5 bg-varkaya-green text-white text-[10px] font-medium">
            {Math.round(((Number(compareAtPrice) - price) / Number(compareAtPrice)) * 100)}% OFF
          </span>
        )}
      </div>
      <div className="text-sm font-medium">{name}</div>
      {designer && <div className="text-xs text-varkaya-text-light mt-0.5">by {designer}</div>}
      <div className="mt-1.5">
        <span className="text-sm font-semibold">Rs. {price.toLocaleString()}</span>
        {compareAtPrice && Number(compareAtPrice) > price && (
          <span className="text-xs text-varkaya-text-light line-through ml-2">
            Rs. {Number(compareAtPrice).toLocaleString()}
          </span>
        )}
      </div>
    </Link>
  );
}
