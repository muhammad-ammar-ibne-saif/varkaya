"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import Image from "next/image";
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
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    fetch(`${API_URL}/api/products?limit=20&status=published`)
      .then((r) => r.json())
      .then((data) => {
        const allProducts = data.products || [];
        const tryOnProducts = allProducts.filter((p: Product & { aiTryOnEnabled: boolean }) => p.aiTryOnEnabled);
        setProducts(tryOnProducts.length >= 2 ? tryOnProducts : allProducts.slice(0, 8));
      })
      .catch(() => {});
  }, []);

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onload = () => setUploadedImage(reader.result as string);
      reader.readAsDataURL(file);
      setResult(null);
      setError(null);
    }
  }

  async function handleTryOn() {
    if (!selectedProduct || !uploadedFile) return;
    setProcessing(true);
    setError(null);
    setProgress(0);

    // Animate progress bar
    const progressInterval = setInterval(() => {
      setProgress((prev) => Math.min(prev + Math.random() * 8, 90));
    }, 500);

    try {
      const garmentUrl = selectedProduct.images[0]?.url;
      if (!garmentUrl) throw new Error("No garment image available");

      const fullGarmentUrl = garmentUrl.startsWith("http") ? garmentUrl : `${API_URL}${garmentUrl}`;

      const formData = new FormData();
      formData.append("photo", uploadedFile);
      formData.append("garmentUrl", fullGarmentUrl);
      formData.append("garmentDescription", selectedProduct.name);
      formData.append("category", "upper_body");

      const res = await fetch(`${API_URL}/api/ai/try-on`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Try-on failed");
      }

      setProgress(100);
      // Replicate returns the output image URL
      const outputUrl = typeof data.result === "string" ? data.result : Array.isArray(data.result) ? data.result[0] : null;
      setResult(outputUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      clearInterval(progressInterval);
      setProcessing(false);
      setProgress(0);
    }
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Step 1: Upload Photo */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-varkaya-primary text-white text-xs flex items-center justify-center">1</span>
            <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light">Upload Your Photo</h2>
          </div>
          <div className="aspect-[3/4] border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center overflow-hidden relative bg-white">
            {uploadedImage ? (
              <>
                <img src={uploadedImage} alt="Your photo" className="w-full h-full object-cover" />
                <button
                  onClick={() => { setUploadedImage(null); setUploadedFile(null); setResult(null); setError(null); }}
                  className="absolute top-2 right-2 px-2 py-1 bg-white/90 text-xs rounded hover:bg-white shadow-sm"
                >
                  Change
                </button>
              </>
            ) : (
              <label className="cursor-pointer text-center p-6 hover:bg-gray-50 transition-colors w-full h-full flex flex-col items-center justify-center">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-varkaya-primary/40 mb-4">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <p className="text-sm text-varkaya-dark mb-1">Upload your photo</p>
                <p className="text-xs text-gray-400">Full-body photo works best</p>
                <p className="text-[10px] text-gray-300 mt-2">JPG, PNG up to 10MB</p>
                <p className="text-[9px] text-gray-300 mt-3 italic">Your photo will not be saved by Varkaya</p>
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
                onClick={() => { setSelectedProduct(product); setResult(null); setError(null); }}
                className={`aspect-[3/4] bg-gray-100 overflow-hidden relative transition-all rounded ${
                  selectedProduct?.id === product.id ? "ring-2 ring-varkaya-primary shadow-md" : "hover:opacity-80"
                }`}
              >
                {product.images[0] ? (
                  <img src={product.images[0].url.startsWith("http") ? product.images[0].url : `${API_URL}${product.images[0].url}`} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No image</div>
                )}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 p-2">
                  <p className="text-[10px] text-white truncate">{product.name}</p>
                  {product.designer && <p className="text-[8px] text-white/60">{product.designer.name}</p>}
                </div>
                {selectedProduct?.id === product.id && (
                  <div className="absolute top-2 right-2 w-5 h-5 bg-varkaya-primary rounded-full flex items-center justify-center">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
                  </div>
                )}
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
          <div className="aspect-[3/4] border border-gray-200 rounded-lg flex flex-col items-center justify-center overflow-hidden bg-white">
            {processing ? (
              <div className="text-center px-6">
                <div className="w-12 h-12 border-2 border-varkaya-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-sm font-medium text-varkaya-dark mb-1">AI is generating your look...</p>
                <p className="text-xs text-gray-400 mb-4">This may take 15-30 seconds</p>
                <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-varkaya-primary h-full rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : error ? (
              <div className="text-center px-6">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
                </div>
                <p className="text-sm text-red-600 mb-2">{error}</p>
                <button onClick={handleTryOn} className="text-xs text-varkaya-primary hover:underline">Try again</button>
              </div>
            ) : result ? (
              <div className="w-full h-full relative">
                <img src={result} alt="AI Try-On Result" className="w-full h-full object-cover" />
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur p-3 rounded-lg shadow-lg">
                  <p className="text-xs font-semibold text-varkaya-dark">{selectedProduct?.name}</p>
                  <p className="text-[10px] text-varkaya-primary mt-0.5">Rs. {Number(selectedProduct?.price).toLocaleString()}</p>
                  <div className="flex gap-2 mt-2">
                    <Link href={`/products/${selectedProduct?.slug}`} className="flex-1 py-2 bg-varkaya-primary text-white text-[10px] text-center tracking-wider uppercase font-semibold rounded">
                      Buy Now
                    </Link>
                    <button onClick={() => { setResult(null); setError(null); }} className="px-3 py-2 border border-gray-200 text-[10px] rounded hover:bg-gray-50">
                      Try Another
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center p-6">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-varkaya-primary/30 mb-4">
                  <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>
                </svg>
                <p className="text-sm text-gray-500">Upload a photo and select an outfit</p>
                <p className="text-xs text-gray-300 mt-1">Then click &quot;Try It On&quot; below</p>
              </div>
            )}
          </div>
          <button
            onClick={handleTryOn}
            disabled={!uploadedImage || !selectedProduct || processing}
            className="w-full mt-4 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-opacity"
          >
            {processing ? "Processing..." : "Try It On"}
          </button>
        </div>
      </div>

      {/* Style Recommendations */}
      <div className="mt-20">
        <h2 className="font-heading text-2xl font-light text-varkaya-dark text-center mb-8">AI Style Recommendations</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {products.slice(0, 4).map((product) => (
            <Link key={product.id} href={`/products/${product.slug}`} className="group">
              <div className="aspect-[3/4] bg-gray-100 overflow-hidden mb-3 rounded">
                {product.images[0] ? (
                  <img src={product.images[0].url.startsWith("http") ? product.images[0].url : `${API_URL}${product.images[0].url}`} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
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
