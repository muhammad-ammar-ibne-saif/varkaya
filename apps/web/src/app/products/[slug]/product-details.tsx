"use client";

import { Heart, RotateCcw, Ruler, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart-context";
import { discountPercent, formatPrice, imageUrl } from "@/lib/format";
import { useWishlist } from "@/lib/wishlist-context";
import { TryOn } from "./try-on";

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | string;
  compareAtPrice: number | string | null;
  aiTryOnEnabled: boolean;
  images: { id: string; url: string; alt: string | null }[];
  category: { name: string; slug: string } | null;
  designer: { name: string; slug: string; university: string | null } | null;
  variants: { id: string; size: string | null; color: string | null; colorHex: string | null; stock: number }[];
}

const MEASUREMENTS = ["Bust", "Waist", "Hips", "Shoulder", "Length", "Sleeves"] as const;
const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "XXXL", "4XL"];

function bySize(a: string, b: string) {
  const [x, y] = [SIZE_ORDER.indexOf(a.toUpperCase()), SIZE_ORDER.indexOf(b.toUpperCase())];
  return x >= 0 && y >= 0 ? x - y : a.localeCompare(b, "en", { numeric: true });
}

export function ProductDetails({ product, tryOn, freeAbove, estimatedDays }: { product: Product; tryOn: boolean; freeAbove: number | null; estimatedDays: string | null }) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const { variants } = product;

  const sizes = [...new Set(variants.flatMap((v) => v.size ?? []))].sort(bySize);
  const colors = [...new Map(variants.flatMap((v) => (v.color ? [[v.color, v.colorHex] as const] : []))).entries()];

  const [imageIndex, setImageIndex] = useState(0);
  const [color, setColor] = useState<string | null>(colors.length === 1 ? colors[0][0] : null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [custom, setCustom] = useState(false);
  const [measurements, setMeasurements] = useState<Partial<Record<(typeof MEASUREMENTS)[number], string>>>({});
  const [error, setError] = useState("");

  const complete = (!sizes.length || !!size) && (!colors.length || !!color);
  const variant = complete ? variants.find((v) => (!sizes.length || v.size === size) && (!colors.length || v.color === color)) : undefined;
  const anyStock = variants.some((v) => v.stock > 0);
  const soldOut = !custom && (complete ? !variant?.stock : !anyStock);
  const inStock = (match: { size?: string; color?: string }) =>
    variants.some((v) => v.stock > 0 && (!match.size || v.size === match.size) && (!match.color || v.color === match.color));

  const discount = discountPercent(product.price, product.compareAtPrice);
  const wishlisted = has(product.id);
  const mainImage = product.images[imageIndex];

  function addToCart() {
    if (colors.length && !color) return setError("Please choose a colour");
    if (custom) {
      const wrong = MEASUREMENTS.filter((m) => !(Number(measurements[m]) >= 5 && Number(measurements[m]) <= 100));
      if (wrong.length) return setError(`Please enter in inches: ${wrong.join(", ").toLowerCase()}`);
    } else {
      if (sizes.length && !size) return setError("Please choose a size");
      if (!variant?.stock) return setError("This combination is sold out");
    }
    setError("");
    addItem({
      productId: product.id,
      variantId: custom ? undefined : variant!.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      image: product.images[0]?.url ?? "",
      size: custom ? "Custom" : size ?? undefined,
      color: color ?? undefined,
      designer: product.designer?.name,
      customSize: custom ? MEASUREMENTS.map((m) => `${m} ${Number(measurements[m])}"`).join(", ") : undefined,
    });
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12">
      <div className="min-w-0">
        <div className="aspect-[3/4] bg-gray-100 overflow-hidden mb-3">
          {mainImage ? <img src={imageUrl(mainImage.url, 1200)} alt={mainImage.alt || product.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">No image</div>}
        </div>
        {product.images.length > 1 && (
          <div className="grid grid-cols-5 gap-2">
            {product.images.map((img, i) => (
              <button key={img.id} onClick={() => setImageIndex(i)} aria-label={`Show picture ${i + 1}`} aria-current={i === imageIndex} className={`aspect-square bg-gray-100 overflow-hidden ${i === imageIndex ? "ring-2 ring-varkaya-primary" : "hover:opacity-80"}`}>
                <img src={imageUrl(img.url, 200)} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-w-0">
        <h1 className="font-heading text-3xl sm:text-4xl font-light mb-2">{product.name}</h1>
        {product.designer && (
          <p className="text-sm text-varkaya-text-light mb-5">
            Designed by <Link href={`/designers/${product.designer.slug}`} className="font-medium text-varkaya-text hover:text-varkaya-primary">{product.designer.name}</Link>
            {product.designer.university && `, ${product.designer.university}`}
          </p>
        )}
        <div className="flex items-baseline flex-wrap gap-3 mb-7">
          <span className="text-2xl font-semibold">{formatPrice(product.price)}</span>
          {discount && (
            <>
              <span className="text-lg text-varkaya-text-light line-through">{formatPrice(product.compareAtPrice!)}</span>
              <span className="px-2 py-0.5 bg-varkaya-green/10 text-varkaya-green text-sm font-medium">{discount}% off</span>
            </>
          )}
        </div>

        {colors.length > 0 && (
          <fieldset className="mb-6">
            <legend className="text-sm font-medium mb-3">Colour{color && `: ${color}`}</legend>
            <div className="flex gap-3 flex-wrap">
              {colors.map(([name, hex]) => {
                const available = custom || inStock({ color: name, size: size ?? undefined });
                const label = available ? name : `${name}, sold out`;
                return (
                  <button key={name} onClick={() => { setColor(name); setError(""); }} aria-pressed={color === name} aria-label={label} title={label}
                    className={`w-10 h-10 rounded-full border border-gray-300 ${color === name ? "ring-2 ring-varkaya-primary ring-offset-2" : ""} ${available ? "" : "opacity-30"}`} style={{ background: hex || "#ddd" }} />
                );
              })}
            </div>
          </fieldset>
        )}

        {sizes.length > 0 && !custom && (
          <fieldset className="mb-5">
            <legend className="text-sm font-medium mb-3">Size{size && `: ${size}`}</legend>
            <div className="flex gap-2 flex-wrap">
              {sizes.map((s) => {
                const available = inStock({ size: s, color: color ?? undefined });
                return (
                  <button key={s} onClick={() => { setSize(s); setError(""); }} disabled={!available} aria-pressed={size === s}
                    className={`min-w-12 px-4 py-3 text-sm border ${size === s ? "bg-varkaya-dark text-white border-varkaya-dark" : available ? "bg-white border-varkaya-primary/20 hover:border-varkaya-primary" : "border-gray-200 text-gray-400 line-through cursor-not-allowed"}`}>{s}</button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mb-6">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <button onClick={() => { setCustom(!custom); setError(""); }} aria-expanded={custom} className="flex items-center gap-2 text-varkaya-primary hover:underline py-1"><Ruler size={16} strokeWidth={1.5} />{custom ? "Use a standard size" : "Order in my own measurements"}</button>
            <Link href="/size-guide" className="text-varkaya-text-light hover:text-varkaya-primary underline py-1">Size guide</Link>
          </div>
          {custom && (
            <div className="mt-4 p-4 border border-varkaya-primary/20 bg-white">
              <p className="text-sm text-varkaya-text-light mb-3">Enter your measurements in inches.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                {MEASUREMENTS.map((m) => (
                  <label key={m} className="text-xs text-varkaya-text-light">{m}
                    <input type="number" inputMode="decimal" min={5} max={100} step={0.5} value={measurements[m] ?? ""} onChange={(e) => setMeasurements({ ...measurements, [m]: e.target.value })} className="field mt-1 px-3 py-2.5 text-varkaya-dark" />
                  </label>
                ))}
              </div>
              <p className="text-xs text-varkaya-text bg-varkaya-gold/15 p-3">Pieces made to measure need a 50% advance ({formatPrice(Number(product.price) / 2)}) by JazzCash or EasyPaisa, take about 7–10 extra business days, and cannot be returned unless faulty.</p>
            </div>
          )}
        </div>

        {variant && !custom && variant.stock > 0 && variant.stock <= 5 && <p className="text-sm text-varkaya-primary mb-3">Only {variant.stock} left</p>}
        {error && <p role="alert" className="text-sm text-red-600 mb-3">{error}</p>}

        <div className="flex gap-3 mb-8">
          <button onClick={addToCart} disabled={soldOut} className="btn-primary flex-1">{soldOut ? "Sold out" : "Add to cart"}</button>
          <button onClick={() => toggle(product.id)} aria-pressed={wishlisted} aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} className={`w-12 flex items-center justify-center border bg-white ${wishlisted ? "border-red-200 text-red-600" : "border-gray-300 text-gray-600 hover:border-varkaya-primary hover:text-varkaya-primary"}`}><Heart size={19} strokeWidth={1.5} fill={wishlisted ? "currentColor" : "none"} /></button>
        </div>

        {tryOn && <TryOn productId={product.id} />}

        {product.description && (
          <div className="border-t border-varkaya-primary/10 pt-6 mb-6">
            <h2 className="text-sm font-semibold mb-3">Description</h2>
            <p className="text-sm text-varkaya-text leading-relaxed whitespace-pre-line">{product.description}</p>
          </div>
        )}

        <ul className="border-t border-varkaya-primary/10 pt-6 space-y-3 text-sm text-varkaya-text-light">
          <li className="flex items-center gap-3"><Truck size={17} strokeWidth={1.5} className="flex-shrink-0" />{freeAbove === null ? "Delivery across Pakistan" : freeAbove === 0 ? "Free delivery across Pakistan" : `Free delivery on orders over ${formatPrice(freeAbove)}`}{estimatedDays && `, usually ${estimatedDays}`}</li>
          <li className="flex items-center gap-3"><RotateCcw size={17} strokeWidth={1.5} className="flex-shrink-0" /><Link href="/refund" className="hover:text-varkaya-primary">7-day returns on standard sizes</Link></li>
        </ul>
      </div>
    </div>
  );
}
