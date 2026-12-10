"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/toast";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface Variant {
  id: string;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  stock: number;
}

interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  aiTryOnEnabled: boolean;
  images: ProductImage[];
  category: { name: string; slug: string } | null;
  designer: { name: string; slug: string; university: string | null } | null;
  variants: Variant[];
}

export function ProductDetails({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { token } = useAuth();
  const { toast } = useToast();
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState(false);

  const sizes = [...new Set(product.variants.map((v) => v.size).filter(Boolean))] as string[];
  const colors = product.variants
    .filter((v) => v.color)
    .reduce(
      (acc, v) => {
        if (!acc.find((c) => c.color === v.color))
          acc.push({ color: v.color!, hex: v.colorHex || "#000" });
        return acc;
      },
      [] as { color: string; hex: string }[]
    );

  const selectedVariant = product.variants.find(
    (v) =>
      (selectedColor ? v.color === selectedColor : true) &&
      (selectedSize ? v.size === selectedSize : true)
  );

  const inStock = selectedVariant ? selectedVariant.stock > 0 : product.variants.some((v) => v.stock > 0);
  const stockCount = selectedVariant?.stock;

  const discount = product.compareAtPrice
    ? Math.round(
        ((Number(product.compareAtPrice) - Number(product.price)) /
          Number(product.compareAtPrice)) *
          100
      )
    : null;

  function isSizeAvailable(size: string): boolean {
    return product.variants.some(
      (v) =>
        v.size === size &&
        v.stock > 0 &&
        (selectedColor ? v.color === selectedColor : true)
    );
  }

  function isColorAvailable(color: string): boolean {
    return product.variants.some(
      (v) =>
        v.color === color &&
        v.stock > 0 &&
        (selectedSize ? v.size === selectedSize : true)
    );
  }

  function handleAddToCart() {
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      image: product.images[0]?.url || "",
      size: selectedSize || undefined,
      color: selectedColor || undefined,
      designer: product.designer?.name || undefined,
    });
  }

  async function handleWishlist() {
    if (!token) {
      toast("Sign in to add to wishlist", "info");
      return;
    }
    try {
      await fetch(`${API_URL}/api/checkout/wishlist/${product.id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      setWishlisted(!wishlisted);
      toast(wishlisted ? "Removed from wishlist" : "Added to wishlist");
    } catch {
      toast("Failed to update wishlist", "error");
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
      {/* Image gallery */}
      <div>
        <div className="aspect-[3/4] bg-gray-100 overflow-hidden mb-4">
          {product.images[selectedImage] ? (
            <img
              src={product.images[selectedImage].url}
              alt={product.images[selectedImage].alt || product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
              No image
            </div>
          )}
        </div>
        {product.images.length > 1 && (
          <div className="grid grid-cols-5 gap-3">
            {product.images.map((img, i) => (
              <button
                key={img.id}
                onClick={() => setSelectedImage(i)}
                className={`aspect-square bg-gray-100 overflow-hidden transition-all ${
                  i === selectedImage
                    ? "ring-2 ring-varkaya-primary"
                    : "hover:opacity-80"
                }`}
              >
                <img
                  src={img.url}
                  alt={img.alt || product.name}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product info */}
      <div>
        {product.category && (
          <Link
            href={`/products?category=${product.category.slug}`}
            className="text-[10px] tracking-[0.15em] uppercase text-varkaya-primary hover:underline"
          >
            {product.category.name}
          </Link>
        )}
        <h1 className="font-heading text-4xl font-light mb-2 mt-1">
          {product.name}
        </h1>
        {product.designer && (
          <div className="text-sm text-varkaya-text-light mb-6">
            Designed by{" "}
            <Link
              href={`/designers/${product.designer.slug}`}
              className="font-medium text-varkaya-text hover:text-varkaya-primary"
            >
              {product.designer.name}
            </Link>
            {product.designer.university && (
              <span> · {product.designer.university}</span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="flex items-baseline gap-3 mb-8">
          <span className="text-2xl font-semibold">
            Rs. {Number(product.price).toLocaleString()}
          </span>
          {product.compareAtPrice && (
            <>
              <span className="text-lg text-varkaya-text-light line-through">
                Rs. {Number(product.compareAtPrice).toLocaleString()}
              </span>
              <span className="px-2 py-0.5 bg-varkaya-green/10 text-varkaya-green text-xs font-medium">
                {discount}% OFF
              </span>
            </>
          )}
        </div>

        {/* Color selector */}
        {colors.length > 0 && (
          <div className="mb-6">
            <div className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-2">
              Color{selectedColor && ` — ${selectedColor}`}
            </div>
            <div className="flex gap-2">
              {colors.map((c) => {
                const available = isColorAvailable(c.color);
                return (
                  <button
                    key={c.color}
                    onClick={() =>
                      setSelectedColor(
                        selectedColor === c.color ? null : c.color
                      )
                    }
                    className={`relative w-10 h-10 rounded-full transition-all ${
                      selectedColor === c.color
                        ? "ring-2 ring-varkaya-primary ring-offset-2"
                        : "border-2 border-gray-200 hover:border-gray-400"
                    } ${!available ? "opacity-40" : ""}`}
                    style={{ background: c.hex }}
                    title={`${c.color}${available ? "" : " — sold out"}`}
                  >
                    {!available && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-[120%] h-[1px] bg-gray-400 rotate-45 absolute" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Size selector */}
        {sizes.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light">
                Size{selectedSize && ` — ${selectedSize}`}
              </div>
              <button className="text-xs text-varkaya-primary hover:underline">
                Size guide
              </button>
            </div>
            <div className="flex gap-2">
              {sizes.map((size) => {
                const available = isSizeAvailable(size);
                return (
                  <button
                    key={size}
                    onClick={() =>
                      setSelectedSize(selectedSize === size ? null : size)
                    }
                    disabled={!available}
                    className={`px-5 py-3 text-sm transition-all ${
                      selectedSize === size
                        ? "bg-varkaya-dark text-white border border-varkaya-dark"
                        : available
                          ? "border border-varkaya-primary/10 hover:border-varkaya-primary"
                          : "border border-gray-100 text-gray-300 line-through cursor-not-allowed"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Stock indicator */}
        {selectedVariant && (
          <div className="mb-4 text-xs">
            {stockCount !== undefined && stockCount > 0 ? (
              <span
                className={
                  stockCount <= 3
                    ? "text-orange-600"
                    : "text-varkaya-green"
                }
              >
                {stockCount <= 3
                  ? `Only ${stockCount} left in stock`
                  : "In stock"}
              </span>
            ) : (
              <span className="text-red-500">Out of stock</span>
            )}
          </div>
        )}

        {/* Add to cart + wishlist */}
        <div className="flex gap-3 mb-8">
          <button
            onClick={handleAddToCart}
            disabled={!inStock}
            className={`flex-1 py-3.5 text-xs tracking-[0.1em] uppercase font-semibold transition-all ${
              inStock
                ? "bg-varkaya-primary text-varkaya-cream hover:opacity-90"
                : "bg-gray-200 text-gray-400 cursor-not-allowed"
            }`}
          >
            {inStock ? "Add to cart" : "Out of stock"}
          </button>
          <button
            onClick={handleWishlist}
            className={`w-12 h-12 flex items-center justify-center border transition-colors ${
              wishlisted
                ? "bg-red-50 border-red-200 text-red-500"
                : "border-gray-200 text-gray-400 hover:border-varkaya-primary hover:text-varkaya-primary"
            }`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill={wishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
          {product.aiTryOnEnabled && (
            <Link
              href="/ai-try-on"
              className="px-6 py-3.5 border border-varkaya-primary text-varkaya-primary text-xs tracking-[0.1em] uppercase font-semibold hover:bg-varkaya-primary hover:text-varkaya-cream transition-colors"
            >
              AI Try-On
            </Link>
          )}
        </div>

        {/* Description */}
        {product.description && (
          <div className="border-t border-varkaya-primary/6 pt-6 mb-6">
            <h3 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-3">
              Description
            </h3>
            <p className="text-sm text-varkaya-text leading-relaxed">
              {product.description}
            </p>
          </div>
        )}

        {/* Delivery info */}
        <div className="border-t border-varkaya-primary/6 pt-6 space-y-3">
          <div className="flex items-center gap-3 text-sm text-varkaya-text-light">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            Free delivery across Pakistan
          </div>
          <div className="flex items-center gap-3 text-sm text-varkaya-text-light">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
              <path d="M12 6v6l4 2" />
            </svg>
            Estimated delivery: 3-5 business days
          </div>
          <div className="flex items-center gap-3 text-sm text-varkaya-text-light">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M17 8l4 4-4 4" />
              <path d="M3 12h18" />
            </svg>
            Easy 7-day returns
          </div>
        </div>
      </div>
    </div>
  );
}
