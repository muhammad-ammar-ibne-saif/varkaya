"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  images: { url: string }[];
  designer: { name: string } | null;
}

export default function AiTryOnPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/products?limit=20&status=published`)
      .then((r) => r.json())
      .then((data) => {
        const tryOnProducts = data.products.filter((p: Product & { aiTryOnEnabled: boolean }) => p.aiTryOnEnabled);
        setProducts(tryOnProducts.length > 0 ? tryOnProducts : data.products.slice(0, 8));
      })
      .catch(() => {});
  }, []);

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setUploadedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  }

  function handleTryOn() {
    if (!selectedProduct || !uploadedImage) return;
    setProcessing(true);
    setTimeout(() => {
      setResult(selectedProduct.images[0]?.url || "");
      setProcessing(false);
    }, 3000);
  }

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-varkaya-primary/10 text-varkaya-primary text-xs tracking-wider uppercase rounded-full mb-4">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 2v10l7-4"/></svg>
          AI-Powered
        </div>
        <h1 className="font-heading text-4xl font-light text-varkaya-dark mb-3">Virtual Try-On</h1>
        <p className="text-sm text-varkaya-text-light max-w-lg mx-auto">
          Upload your photo and see how our outfits look on you. Our AI technology creates a realistic visualization.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-8">
        {/* Step 1: Upload Photo */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-varkaya-primary text-white text-xs flex items-center justify-center">1</span>
            <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light">Upload Your Photo</h2>
          </div>
          <div className="aspect-[3/4] border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center overflow-hidden relative">
            {uploadedImage ? (
              <>
                <img src={uploadedImage} alt="Your photo" className="w-full h-full object-cover" />
                <button
                  onClick={() => { setUploadedImage(null); setResult(null); }}
                  className="absolute top-2 right-2 px-2 py-1 bg-white/90 text-xs rounded hover:bg-white"
                >
                  Change
                </button>
              </>
            ) : (
              <label className="cursor-pointer text-center p-6">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-300 mb-3">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <p className="text-sm text-gray-400 mb-1">Upload your photo</p>
                <p className="text-xs text-gray-300">Full-body photo works best</p>
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            )}
          </div>
        </div>

        {/* Step 2: Select Outfit */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-varkaya-primary text-white text-xs flex items-center justify-center">2</span>
            <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light">Select an Outfit</h2>
          </div>
          <div className="grid grid-cols-2 gap-2 max-h-[500px] overflow-y-auto pr-1">
            {products.map((product) => (
              <button
                key={product.id}
                onClick={() => { setSelectedProduct(product); setResult(null); }}
                className={`aspect-[3/4] bg-gray-100 overflow-hidden relative transition-all ${
                  selectedProduct?.id === product.id ? "ring-2 ring-varkaya-primary" : "hover:opacity-80"
                }`}
              >
                {product.images[0] ? (
                  <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No image</div>
                )}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 p-2">
                  <p className="text-[10px] text-white truncate">{product.name}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Result */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-varkaya-primary text-white text-xs flex items-center justify-center">3</span>
            <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light">See the Result</h2>
          </div>
          <div className="aspect-[3/4] border border-gray-200 rounded-lg flex flex-col items-center justify-center overflow-hidden bg-gray-50">
            {processing ? (
              <div className="text-center">
                <div className="w-10 h-10 border-2 border-varkaya-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm text-varkaya-text-light">AI is generating your look...</p>
                <p className="text-xs text-gray-400 mt-1">This takes a few seconds</p>
              </div>
            ) : result ? (
              <div className="w-full h-full relative">
                <img src={uploadedImage!} alt="Result" className="w-full h-full object-cover opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-b from-varkaya-primary/10 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur p-3 rounded">
                  <p className="text-xs font-semibold text-varkaya-dark">{selectedProduct?.name}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">AI visualization (demo)</p>
                  <Link href={`/products/${selectedProduct?.slug}`} className="text-[10px] text-varkaya-primary hover:underline mt-1 block">
                    View product →
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center p-6">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-300 mb-3">
                  <circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>
                </svg>
                <p className="text-sm text-gray-400">Upload a photo and select an outfit</p>
                <p className="text-xs text-gray-300 mt-1">Then click &quot;Try It On&quot;</p>
              </div>
            )}
          </div>
          <button
            onClick={handleTryOn}
            disabled={!uploadedImage || !selectedProduct || processing}
            className="w-full mt-4 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {processing ? "Processing..." : "Try It On"}
          </button>
        </div>
      </div>

      {/* Style Recommendations */}
      <div className="mt-20">
        <h2 className="font-heading text-2xl font-light text-varkaya-dark text-center mb-8">AI Style Recommendations</h2>
        <div className="grid grid-cols-4 gap-6">
          {products.slice(0, 4).map((product) => (
            <Link key={product.id} href={`/products/${product.slug}`} className="group">
              <div className="aspect-[3/4] bg-gray-100 overflow-hidden mb-3">
                {product.images[0] ? (
                  <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No image</div>
                )}
              </div>
              <div className="text-xs text-varkaya-primary mb-0.5">Recommended for you</div>
              <div className="text-sm font-medium text-varkaya-dark group-hover:text-varkaya-primary">{product.name}</div>
              <div className="text-sm mt-1">Rs. {Number(product.price).toLocaleString()}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
