"use client";

import { useState, useEffect, useRef } from "react";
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

interface RecommendedProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  images: { url: string }[];
  designer: { name: string } | null;
}

export function ProductDetails({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { token } = useAuth();
  const { toast } = useToast();
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [useCustomSize, setUseCustomSize] = useState(false);
  const [customMeasurements, setCustomMeasurements] = useState({
    bust: "", waist: "", hips: "", shoulder: "", length: "", sleeves: "",
  });
  const [recommendations, setRecommendations] = useState<RecommendedProduct[]>([]);

  // AI Try-On state
  const [tryOnOpen, setTryOnOpen] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [tryOnProcessing, setTryOnProcessing] = useState(false);
  const [tryOnResult, setTryOnResult] = useState<string | null>(null);
  const [tryOnError, setTryOnError] = useState<string | null>(null);
  const [tryOnProgress, setTryOnProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const catSlug = product.category?.slug;
    if (catSlug) {
      fetch(`${API_URL}/api/products?category=${catSlug}&limit=5&status=published`)
        .then((r) => r.json())
        .then((data) => {
          const filtered = (data.products || []).filter((p: RecommendedProduct) => p.id !== product.id);
          setRecommendations(filtered.slice(0, 4));
        })
        .catch(() => {});
    }
  }, [product.id, product.category?.slug]);

  const sizes = [...new Set(product.variants.map((v) => v.size).filter(Boolean))] as string[];
  const colors = product.variants
    .filter((v) => v.color)
    .reduce((acc, v) => {
      if (!acc.find((c) => c.color === v.color)) acc.push({ color: v.color!, hex: v.colorHex || "#000" });
      return acc;
    }, [] as { color: string; hex: string }[]);

  const selectedVariant = product.variants.find(
    (v) => (selectedColor ? v.color === selectedColor : true) && (selectedSize ? v.size === selectedSize : true)
  );
  const inStock = selectedVariant ? selectedVariant.stock > 0 : product.variants.some((v) => v.stock > 0);
  const stockCount = selectedVariant?.stock;
  const discount = product.compareAtPrice
    ? Math.round(((Number(product.compareAtPrice) - Number(product.price)) / Number(product.compareAtPrice)) * 100)
    : null;

  function isSizeAvailable(size: string): boolean {
    return product.variants.some((v) => v.size === size && v.stock > 0 && (selectedColor ? v.color === selectedColor : true));
  }
  function isColorAvailable(color: string): boolean {
    return product.variants.some((v) => v.color === color && v.stock > 0 && (selectedSize ? v.size === selectedSize : true));
  }

  function handleAddToCart() {
    const customSizeNote = useCustomSize
      ? `Custom: Bust ${customMeasurements.bust}", Waist ${customMeasurements.waist}", Hips ${customMeasurements.hips}", Shoulder ${customMeasurements.shoulder}", Length ${customMeasurements.length}", Sleeves ${customMeasurements.sleeves}"`
      : undefined;
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      image: product.images[0]?.url || "",
      size: useCustomSize ? "Custom" : selectedSize || undefined,
      color: selectedColor || undefined,
      designer: product.designer?.name || undefined,
      customSize: customSizeNote,
    });
  }

  async function handleWishlist() {
    if (!token) { toast("Sign in to add to wishlist", "info"); return; }
    try {
      await fetch(`${API_URL}/api/checkout/wishlist/${product.id}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      setWishlisted(!wishlisted);
      toast(wishlisted ? "Removed from wishlist" : "Added to wishlist");
    } catch { toast("Failed to update wishlist", "error"); }
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onload = () => setUploadedImage(reader.result as string);
      reader.readAsDataURL(file);
      setTryOnResult(null);
      setTryOnError(null);
    }
  }

  async function handleTryOn() {
    if (!uploadedFile) return;
    setTryOnProcessing(true);
    setTryOnError(null);
    setTryOnProgress(0);
    const progressInterval = setInterval(() => {
      setTryOnProgress((prev) => Math.min(prev + Math.random() * 8, 90));
    }, 500);
    try {
      const garmentUrl = product.images[0]?.url;
      if (!garmentUrl) throw new Error("No garment image available");
      const fullGarmentUrl = garmentUrl.startsWith("http") ? garmentUrl : `${API_URL}${garmentUrl}`;
      const formData = new FormData();
      formData.append("photo", uploadedFile);
      formData.append("garmentUrl", fullGarmentUrl);
      formData.append("garmentDescription", product.name);
      formData.append("category", "upper_body");
      const res = await fetch(`${API_URL}/api/ai/try-on`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Try-on failed");
      setTryOnProgress(100);
      const outputUrl = typeof data.result === "string" ? data.result : Array.isArray(data.result) ? data.result[0] : null;
      setTryOnResult(outputUrl);
    } catch (err) {
      setTryOnError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      clearInterval(progressInterval);
      setTryOnProcessing(false);
      setTryOnProgress(0);
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12">
        {/* Image gallery */}
        <div>
          <div className="aspect-[3/4] bg-gray-100 overflow-hidden mb-3 sm:mb-4">
            {product.images[selectedImage] ? (
              <img src={product.images[selectedImage].url} alt={product.images[selectedImage].alt || product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">No image</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-5 gap-2 sm:gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(i)}
                  className={`aspect-square bg-gray-100 overflow-hidden transition-all ${i === selectedImage ? "ring-2 ring-varkaya-primary" : "hover:opacity-80"}`}
                >
                  <img src={img.url} alt={img.alt || product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product info */}
        <div>
          {product.category && (
            <Link href={`/products?category=${product.category.slug}`} className="text-[10px] tracking-[0.15em] uppercase text-varkaya-primary hover:underline">
              {product.category.name}
            </Link>
          )}
          <h1 className="font-heading text-2xl sm:text-4xl font-light mb-2 mt-1">{product.name}</h1>
          {product.designer && (
            <div className="text-sm text-varkaya-text-light mb-4 sm:mb-6">
              Designed by{" "}
              <Link href={`/designers/${product.designer.slug}`} className="font-medium text-varkaya-text hover:text-varkaya-primary">
                {product.designer.name}
              </Link>
              {product.designer.university && <span> · {product.designer.university}</span>}
            </div>
          )}

          {/* Price */}
          <div className="flex items-baseline gap-3 mb-6 sm:mb-8">
            <span className="text-xl sm:text-2xl font-semibold">Rs. {Number(product.price).toLocaleString()}</span>
            {product.compareAtPrice && (
              <>
                <span className="text-base sm:text-lg text-varkaya-text-light line-through">Rs. {Number(product.compareAtPrice).toLocaleString()}</span>
                <span className="px-2 py-0.5 bg-varkaya-green/10 text-varkaya-green text-xs font-medium">{discount}% OFF</span>
              </>
            )}
          </div>

          {/* Color selector */}
          {colors.length > 0 && (
            <div className="mb-5 sm:mb-6">
              <div className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-2">
                Color{selectedColor && ` — ${selectedColor}`}
              </div>
              <div className="flex gap-2 flex-wrap">
                {colors.map((c) => {
                  const available = isColorAvailable(c.color);
                  return (
                    <button
                      key={c.color}
                      onClick={() => setSelectedColor(selectedColor === c.color ? null : c.color)}
                      className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all ${
                        selectedColor === c.color ? "ring-2 ring-varkaya-primary ring-offset-2" : "border-2 border-gray-200 hover:border-gray-400"
                      } ${!available ? "opacity-40" : ""}`}
                      style={{ background: c.hex }}
                      title={`${c.color}${available ? "" : " — sold out"}`}
                    >
                      {!available && <div className="absolute inset-0 flex items-center justify-center"><div className="w-[120%] h-[1px] bg-gray-400 rotate-45 absolute" /></div>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size selector */}
          {sizes.length > 0 && !useCustomSize && (
            <div className="mb-6 sm:mb-8">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light">
                  Size{selectedSize && ` — ${selectedSize}`}
                </div>
                <Link href="/size-guide" className="text-xs text-varkaya-primary hover:underline">Size guide</Link>
              </div>
              <div className="flex gap-2 flex-wrap">
                {sizes.map((size) => {
                  const available = isSizeAvailable(size);
                  return (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(selectedSize === size ? null : size)}
                      disabled={!available}
                      className={`px-4 sm:px-5 py-2.5 sm:py-3 text-sm transition-all ${
                        selectedSize === size
                          ? "bg-varkaya-dark text-white border border-varkaya-dark"
                          : available ? "border border-varkaya-primary/10 hover:border-varkaya-primary" : "border border-gray-100 text-gray-300 line-through cursor-not-allowed"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom size toggle */}
          <div className="mb-6">
            <button
              onClick={() => { setUseCustomSize(!useCustomSize); if (!useCustomSize) setSelectedSize(null); }}
              className={`flex items-center gap-2 text-xs transition-colors ${useCustomSize ? "text-varkaya-primary font-semibold" : "text-varkaya-text-light hover:text-varkaya-primary"}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 3h18v18H3z" /><path d="M12 3v18" /><path d="M3 12h18" />
              </svg>
              {useCustomSize ? "Use standard sizes" : "Need a custom size?"}
            </button>

            {useCustomSize && (
              <div className="mt-4 p-4 border border-varkaya-primary/15 bg-varkaya-primary/3 space-y-3">
                <p className="text-xs text-varkaya-text-light mb-2">Enter your measurements in inches. <Link href="/size-guide" className="text-varkaya-primary hover:underline">See how to measure</Link></p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(["bust", "waist", "hips", "shoulder", "length", "sleeves"] as const).map((field) => (
                    <div key={field}>
                      <label className="block text-[10px] uppercase tracking-wider text-varkaya-text-light mb-1">{field}</label>
                      <input
                        type="number"
                        step="0.5"
                        value={customMeasurements[field]}
                        onChange={(e) => setCustomMeasurements({ ...customMeasurements, [field]: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary"
                        placeholder='e.g. 36"'
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-varkaya-text-light">Custom sizes may take 7-10 additional business days for tailoring.</p>
              </div>
            )}
          </div>

          {/* Stock indicator */}
          {selectedVariant && !useCustomSize && (
            <div className="mb-4 text-xs">
              {stockCount !== undefined && stockCount > 0 ? (
                <span className={stockCount <= 3 ? "text-orange-600" : "text-varkaya-green"}>
                  {stockCount <= 3 ? `Only ${stockCount} left in stock` : "In stock"}
                </span>
              ) : (
                <span className="text-red-500">Out of stock</span>
              )}
            </div>
          )}

          {/* Add to cart + wishlist */}
          <div className="flex gap-2 sm:gap-3 mb-6 sm:mb-8">
            <button
              onClick={handleAddToCart}
              disabled={!inStock && !useCustomSize}
              className={`flex-1 py-3 sm:py-3.5 text-xs tracking-[0.1em] uppercase font-semibold transition-all ${
                inStock || useCustomSize ? "bg-varkaya-primary text-varkaya-cream hover:opacity-90" : "bg-gray-200 text-gray-400 cursor-not-allowed"
              }`}
            >
              {inStock || useCustomSize ? "Add to cart" : "Out of stock"}
            </button>
            <button
              onClick={handleWishlist}
              className={`w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center border transition-colors ${
                wishlisted ? "bg-red-50 border-red-200 text-red-500" : "border-gray-200 text-gray-400 hover:border-varkaya-primary hover:text-varkaya-primary"
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill={wishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>

          {/* AI Try-On inline */}
          {product.aiTryOnEnabled && (
            <div className="border border-varkaya-primary/10 mb-6 sm:mb-8">
              <button
                onClick={() => setTryOnOpen(!tryOnOpen)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-varkaya-primary/3 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-varkaya-primary">
                    <path d="M12 2a10 10 0 1 0 10 10" /><path d="M12 2v10l7-4" />
                  </svg>
                  <span className="text-xs tracking-wider uppercase font-semibold text-varkaya-primary">AI Virtual Try-On</span>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={`text-gray-400 transition-transform ${tryOnOpen ? "rotate-180" : ""}`}>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {tryOnOpen && (
                <div className="px-4 pb-4 space-y-4">
                  <p className="text-xs text-varkaya-text-light">Upload a full-body photo and see how this outfit looks on you.</p>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Upload area */}
                    <div className="aspect-[3/4] border-2 border-dashed border-gray-200 rounded overflow-hidden relative bg-white">
                      {uploadedImage ? (
                        <>
                          <img src={uploadedImage} alt="Your photo" className="w-full h-full object-cover" />
                          <button
                            onClick={() => { setUploadedImage(null); setUploadedFile(null); setTryOnResult(null); setTryOnError(null); }}
                            className="absolute top-1.5 right-1.5 px-2 py-0.5 bg-white/90 text-[10px] rounded hover:bg-white shadow-sm"
                          >
                            Change
                          </button>
                        </>
                      ) : (
                        <label className="cursor-pointer text-center p-3 hover:bg-gray-50 transition-colors w-full h-full flex flex-col items-center justify-center">
                          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-varkaya-primary/40 mb-2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
                          </svg>
                          <p className="text-[10px] sm:text-xs text-varkaya-dark">Upload your photo</p>
                          <p className="text-[9px] sm:text-[10px] text-gray-400 mt-0.5">Full-body photo works best</p>
                          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                        </label>
                      )}
                    </div>

                    {/* Result area */}
                    <div className="aspect-[3/4] border border-gray-200 rounded overflow-hidden bg-white flex items-center justify-center">
                      {tryOnProcessing ? (
                        <div className="text-center px-3">
                          <div className="w-8 h-8 border-2 border-varkaya-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                          <p className="text-[10px] sm:text-xs text-varkaya-dark">Generating...</p>
                          <p className="text-[9px] text-gray-400 mb-2">15-30 seconds</p>
                          <div className="w-full bg-gray-100 rounded-full h-1 overflow-hidden">
                            <div className="bg-varkaya-primary h-full rounded-full transition-all duration-500" style={{ width: `${tryOnProgress}%` }} />
                          </div>
                        </div>
                      ) : tryOnError ? (
                        <div className="text-center px-3">
                          <p className="text-[10px] text-red-500 mb-1">{tryOnError}</p>
                          <button onClick={handleTryOn} className="text-[10px] text-varkaya-primary hover:underline">Try again</button>
                        </div>
                      ) : tryOnResult ? (
                        <img src={tryOnResult} alt="AI Try-On Result" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center px-3">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-varkaya-primary/20 mb-2">
                            <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
                          </svg>
                          <p className="text-[10px] text-gray-400">Result will appear here</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={handleTryOn}
                    disabled={!uploadedImage || tryOnProcessing}
                    className="w-full py-2.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                  >
                    {tryOnProcessing ? "Processing..." : "Try It On"}
                  </button>

                  <p className="text-[10px] text-gray-400 text-center flex items-center justify-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                    Your photo will not be saved by Varkaya. It is processed in real-time and immediately discarded.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          {product.description && (
            <div className="border-t border-varkaya-primary/6 pt-5 sm:pt-6 mb-5 sm:mb-6">
              <h3 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-3">Description</h3>
              <p className="text-sm text-varkaya-text leading-relaxed">{product.description}</p>
            </div>
          )}

          {/* Delivery info */}
          <div className="border-t border-varkaya-primary/6 pt-5 sm:pt-6 space-y-3">
            <div className="flex items-center gap-3 text-sm text-varkaya-text-light">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z" /><circle cx="12" cy="10" r="3" /></svg>
              Free delivery across Pakistan
            </div>
            <div className="flex items-center gap-3 text-sm text-varkaya-text-light">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" /><path d="M12 6v6l4 2" /></svg>
              Estimated delivery: 3-5 business days
            </div>
            <div className="flex items-center gap-3 text-sm text-varkaya-text-light">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 8l4 4-4 4" /><path d="M3 12h18" /></svg>
              Easy 7-day returns
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations / Complete the Look */}
      {recommendations.length > 0 && (
        <div className="mt-12 sm:mt-16 border-t border-gray-100 pt-10 sm:pt-12">
          <div className="text-center mb-8">
            <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">Complete Your Look</div>
            <h2 className="font-heading text-2xl sm:text-3xl font-light">You May Also Like</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
            {recommendations.map((rec) => (
              <Link key={rec.id} href={`/products/${rec.slug}`} className="group">
                <div className="relative aspect-[3/4] bg-gray-100 mb-3 overflow-hidden">
                  {rec.images[0] && (
                    <img src={rec.images[0].url} alt={rec.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  )}
                  {rec.compareAtPrice && Number(rec.compareAtPrice) > Number(rec.price) && (
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-varkaya-green text-white text-[9px] font-medium">
                      {Math.round(((Number(rec.compareAtPrice) - Number(rec.price)) / Number(rec.compareAtPrice)) * 100)}% OFF
                    </span>
                  )}
                </div>
                <div className="text-xs sm:text-sm font-medium text-varkaya-dark group-hover:text-varkaya-primary truncate">{rec.name}</div>
                {rec.designer && <div className="text-[10px] sm:text-xs text-varkaya-text-light mt-0.5">by {rec.designer.name}</div>}
                <div className="mt-1">
                  <span className="text-xs sm:text-sm font-semibold">Rs. {Number(rec.price).toLocaleString()}</span>
                  {rec.compareAtPrice && Number(rec.compareAtPrice) > Number(rec.price) && (
                    <span className="text-[10px] sm:text-xs text-varkaya-text-light line-through ml-1.5">Rs. {Number(rec.compareAtPrice).toLocaleString()}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
