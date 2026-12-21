"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Save, ArrowLeft, Plus, Trash2, Upload, Image, AlertCircle } from "lucide-react";

interface Category { id: string; name: string; slug: string; }
interface Designer { id: string; name: string; slug: string; }
interface Variant { id?: string; size: string; color: string; colorHex: string; stock: number; price: number | null; sku: string; }
interface ImageEntry { id?: string; url: string; alt: string; order: number; }

interface ProductData {
  id?: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  status: string;
  categoryId: string;
  designerId: string;
  aiTryOnEnabled: boolean;
  trending: boolean;
  featured: boolean;
  images: ImageEntry[];
  variants: Variant[];
}

interface FormErrors {
  name?: string;
  slug?: string;
  price?: string;
  variants?: string;
  images?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const emptyProduct: ProductData = {
  name: "", slug: "", description: "", price: 0, compareAtPrice: null,
  status: "draft", categoryId: "", designerId: "", aiTryOnEnabled: false,
  trending: false, featured: false,
  images: [], variants: [],
};

export function ProductForm({ productSlug }: { productSlug?: string }) {
  const router = useRouter();
  const [product, setProduct] = useState<ProductData>(emptyProduct);
  const [categories, setCategories] = useState<Category[]>([]);
  const [designers, setDesigners] = useState<Designer[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!!productSlug);
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saveError, setSaveError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    Promise.all([
      api<Category[]>("/api/content/categories"),
      api<Designer[]>("/api/content/designers"),
    ]).then(([cats, des]) => {
      setCategories(cats);
      setDesigners(des);
    });

    if (productSlug) {
      api<ProductData & { id: string }>(`/api/admin/products/${productSlug}`).then((p) => {
        setResolvedId(p.id!);
        setProduct({
          ...p,
          categoryId: (p as unknown as { categoryId: string }).categoryId || "",
          designerId: (p as unknown as { designerId: string }).designerId || "",
          featured: (p as unknown as { featured: boolean }).featured ?? false,
          images: (p.images || []).map((img, i) => ({ ...img, order: i })),
          variants: p.variants || [],
        });
        setLoading(false);
      });
    }
  }, [productSlug]);

  function updateField<K extends keyof ProductData>(key: K, value: ProductData[K]) {
    setProduct((p) => ({ ...p, [key]: value }));
    if (key === "name") {
      const slug = (value as string).toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
      setProduct((p) => ({ ...p, slug }));
    }
    if (errors[key as keyof FormErrors]) {
      setErrors((e) => ({ ...e, [key]: undefined }));
    }
  }

  function addVariant() {
    setProduct((p) => ({
      ...p,
      variants: [...p.variants, { size: "", color: "", colorHex: "#000000", stock: 0, price: null, sku: "" }],
    }));
  }

  function updateVariant(index: number, field: string, value: string | number | null) {
    setProduct((p) => ({
      ...p,
      variants: p.variants.map((v, i) => (i === index ? { ...v, [field]: value } : v)),
    }));
  }

  function removeVariant(index: number) {
    setProduct((p) => ({ ...p, variants: p.variants.filter((_, i) => i !== index) }));
  }

  function addImage() {
    setProduct((p) => ({
      ...p,
      images: [...p.images, { url: "", alt: "", order: p.images.length }],
    }));
  }

  function updateImage(index: number, field: string, value: string) {
    setProduct((p) => ({
      ...p,
      images: p.images.map((img, i) => (i === index ? { ...img, [field]: value } : img)),
    }));
  }

  function removeImage(index: number) {
    setProduct((p) => ({ ...p, images: p.images.filter((_, i) => i !== index) }));
  }

  function compressImage(file: File, maxWidth = 1600, quality = 0.8): Promise<File> {
    return new Promise((resolve) => {
      if (!file.type.startsWith("image/") || file.size < 200 * 1024) return resolve(file);
      const img = new window.Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob && blob.size < file.size) {
            resolve(new File([blob], file.name, { type: "image/jpeg" }));
          } else {
            resolve(file);
          }
        }, "image/jpeg", quality);
      };
      img.onerror = () => resolve(file);
      img.src = URL.createObjectURL(file);
    });
  }

  const uploadFiles = useCallback(async (fileList: FileList) => {
    setUploading(true);
    const token = localStorage.getItem("varkaya_token");
    const newImages: ImageEntry[] = [];

    const uploadOne = async (file: File) => {
      if (!file.type.startsWith("image/")) return;
      const compressed = await compressImage(file);
      const formData = new FormData();
      formData.append("file", compressed);
      formData.append("folder", "/products");
      try {
        const res = await fetch(`${API_URL}/api/admin/media/upload`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        if (res.ok) {
          const media = await res.json();
          const fullUrl = media.url.startsWith("http") ? media.url : `${API_URL}${media.url}`;
          newImages.push({ url: fullUrl, alt: file.name.replace(/\.[^.]+$/, ""), order: 0 });
        }
      } catch {}
    };

    const files = Array.from(fileList);
    const batchSize = 3;
    for (let i = 0; i < files.length; i += batchSize) {
      await Promise.all(files.slice(i, i + batchSize).map(uploadOne));
    }

    if (newImages.length > 0) {
      setProduct((p) => ({
        ...p,
        images: [...p.images, ...newImages.map((img, i) => ({ ...img, order: p.images.length + i }))],
      }));
    }
    setUploading(false);
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  }

  function validate(): boolean {
    const errs: FormErrors = {};
    if (!product.name.trim()) errs.name = "Product name is required";
    if (!product.slug.trim()) errs.slug = "Slug is required";
    if (product.price <= 0) errs.price = "Price must be greater than 0";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSave() {
    setSaveError("");
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: Number(product.price),
        compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
        status: product.status,
        categoryId: product.categoryId || null,
        designerId: product.designerId || null,
        aiTryOnEnabled: product.aiTryOnEnabled,
        trending: product.trending,
        featured: product.featured,
        images: product.images.filter((img) => img.url),
        variants: product.variants.filter((v) => v.size || v.color),
      };

      if (resolvedId) {
        await api(`/api/admin/products/${resolvedId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await api("/api/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      router.push("/products");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  }

  function getImageSrc(url: string): string {
    if (!url) return "";
    if (url.startsWith("http") || url.startsWith("data:")) return url;
    return `${API_URL}${url}`;
  }

  if (loading) {
    return <div className="p-8 text-gray-400 text-sm">Loading product...</div>;
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => router.push("/products")} className="p-2 rounded hover:bg-gray-100">
          <ArrowLeft size={18} className="text-gray-400" />
        </button>
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">
            {productSlug ? "Edit Product" : "New Product"}
          </h1>
        </div>
      </div>

      {saveError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-center gap-3 text-sm text-red-700">
          <AlertCircle size={16} /> {saveError}
        </div>
      )}

      <div className="space-y-6">
        {/* Basic Info */}
        <section className="bg-white rounded-lg border border-gray-100 p-6">
          <h2 className="text-sm font-medium text-varkaya-dark mb-4">Basic Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Product Name *</label>
              <input
                type="text"
                value={product.name}
                onChange={(e) => updateField("name", e.target.value)}
                className={`w-full px-3 py-2 border rounded text-sm focus:outline-none focus:border-varkaya-primary ${errors.name ? "border-red-300 bg-red-50/30" : "border-gray-200"}`}
                placeholder="Enter product name"
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Slug *</label>
              <input
                type="text"
                value={product.slug}
                onChange={(e) => updateField("slug", e.target.value)}
                className={`w-full px-3 py-2 border rounded text-sm font-mono focus:outline-none focus:border-varkaya-primary ${errors.slug ? "border-red-300 bg-red-50/30" : "border-gray-200"}`}
              />
              {errors.slug && <p className="text-xs text-red-500 mt-1">{errors.slug}</p>}
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Description</label>
              <textarea
                value={product.description}
                onChange={(e) => updateField("description", e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary resize-none"
                placeholder="Describe the product..."
              />
            </div>
          </div>
        </section>

        {/* Pricing & Status */}
        <section className="bg-white rounded-lg border border-gray-100 p-6">
          <h2 className="text-sm font-medium text-varkaya-dark mb-4">Pricing & Status</h2>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Price (Rs.) *</label>
              <input
                type="number"
                value={product.price}
                onChange={(e) => updateField("price", Number(e.target.value))}
                className={`w-full px-3 py-2 border rounded text-sm focus:outline-none focus:border-varkaya-primary ${errors.price ? "border-red-300 bg-red-50/30" : "border-gray-200"}`}
                min="0"
              />
              {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Compare At Price</label>
              <input
                type="number"
                value={product.compareAtPrice || ""}
                onChange={(e) => updateField("compareAtPrice", e.target.value ? Number(e.target.value) : null)}
                placeholder="Original price"
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                min="0"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Status</label>
              <select
                value={product.status}
                onChange={(e) => updateField("status", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Category</label>
              <select
                value={product.categoryId}
                onChange={(e) => updateField("categoryId", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-4 mt-4">
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Designer</label>
              <select
                value={product.designerId}
                onChange={(e) => updateField("designerId", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              >
                <option value="">No designer</option>
                {designers.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-6 col-span-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={product.aiTryOnEnabled}
                  onChange={(e) => updateField("aiTryOnEnabled", e.target.checked)}
                  className="rounded border-gray-300 text-varkaya-primary focus:ring-varkaya-primary"
                />
                <span className="text-sm text-gray-600">AI Try-On Enabled</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={product.trending}
                  onChange={(e) => updateField("trending", e.target.checked)}
                  className="rounded border-gray-300 text-varkaya-primary focus:ring-varkaya-primary"
                />
                <span className="text-sm text-gray-600">Trending</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={product.featured}
                  onChange={(e) => updateField("featured", e.target.checked)}
                  className="rounded border-gray-300 text-varkaya-primary focus:ring-varkaya-primary"
                />
                <span className="text-sm text-gray-600">Featured</span>
              </label>
            </div>
          </div>
        </section>

        {/* Images — Upload + URL */}
        <section className="bg-white rounded-lg border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-varkaya-dark">Images</h2>
            <div className="flex items-center gap-3">
              <label className="text-xs text-varkaya-primary flex items-center gap-1 hover:underline cursor-pointer">
                <Upload size={12} /> Upload
                <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
              </label>
              <button onClick={addImage} className="text-xs text-varkaya-primary flex items-center gap-1 hover:underline">
                <Plus size={12} /> Add URL
              </button>
            </div>
          </div>

          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg transition-colors mb-4 ${
              dragOver ? "border-varkaya-primary bg-varkaya-primary/5" : "border-gray-200"
            } ${uploading ? "opacity-50 pointer-events-none" : ""}`}
          >
            {product.images.length === 0 && !uploading ? (
              <div className="text-center py-8">
                <Image size={28} className="mx-auto text-gray-300 mb-2" />
                <p className="text-xs text-gray-400 mb-1">Drag & drop images here, or use the buttons above</p>
                <p className="text-[10px] text-gray-300">Supports JPG, PNG, WebP</p>
              </div>
            ) : (
              <div className="p-4">
                <div className="grid grid-cols-2 gap-3">
                  {product.images.map((img, i) => (
                    <div key={i} className="flex items-center gap-3 bg-gray-50 rounded-lg p-2">
                      <div
                        className="w-16 h-16 rounded bg-gray-200 flex-shrink-0 bg-cover bg-center overflow-hidden"
                      >
                        {img.url ? (
                          <img src={getImageSrc(img.url)} alt={img.alt} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><Image size={16} className="text-gray-400" /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <input
                          type="text"
                          value={img.url}
                          onChange={(e) => updateImage(i, "url", e.target.value)}
                          placeholder="Image URL"
                          className="w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-varkaya-primary"
                        />
                        <input
                          type="text"
                          value={img.alt}
                          onChange={(e) => updateImage(i, "alt", e.target.value)}
                          placeholder="Alt text"
                          className="w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-varkaya-primary"
                        />
                      </div>
                      <button onClick={() => removeImage(i)} className="p-1.5 rounded hover:bg-red-50 flex-shrink-0">
                        <Trash2 size={14} className="text-red-400" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {uploading && (
              <div className="text-center py-4 text-xs text-varkaya-primary">Uploading images...</div>
            )}
          </div>
        </section>

        {/* Variants */}
        <section className="bg-white rounded-lg border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-varkaya-dark">Variants</h2>
            <button onClick={addVariant} className="text-xs text-varkaya-primary flex items-center gap-1 hover:underline">
              <Plus size={12} /> Add Variant
            </button>
          </div>
          {product.variants.length > 0 && (
            <div className="border border-gray-100 rounded overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-gray-100">
                    <th className="text-left p-2 text-[10px] font-medium text-gray-400 uppercase">Size</th>
                    <th className="text-left p-2 text-[10px] font-medium text-gray-400 uppercase">Color</th>
                    <th className="text-center p-2 text-[10px] font-medium text-gray-400 uppercase">Hex</th>
                    <th className="text-left p-2 text-[10px] font-medium text-gray-400 uppercase">SKU</th>
                    <th className="text-right p-2 text-[10px] font-medium text-gray-400 uppercase">Stock</th>
                    <th className="text-right p-2 text-[10px] font-medium text-gray-400 uppercase">Price Override</th>
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {product.variants.map((v, i) => (
                    <tr key={i} className="border-b border-gray-50">
                      <td className="p-2">
                        <input type="text" value={v.size} onChange={(e) => updateVariant(i, "size", e.target.value)} placeholder="S, M, L..." className="w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-varkaya-primary" />
                      </td>
                      <td className="p-2">
                        <input type="text" value={v.color} onChange={(e) => updateVariant(i, "color", e.target.value)} placeholder="Color name" className="w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-varkaya-primary" />
                      </td>
                      <td className="p-2 text-center">
                        <input type="color" value={v.colorHex} onChange={(e) => updateVariant(i, "colorHex", e.target.value)} className="w-6 h-6 rounded border border-gray-200 cursor-pointer" />
                      </td>
                      <td className="p-2">
                        <input type="text" value={v.sku} onChange={(e) => updateVariant(i, "sku", e.target.value)} placeholder="SKU" className="w-full px-2 py-1 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-varkaya-primary" />
                      </td>
                      <td className="p-2">
                        <input type="number" value={v.stock} onChange={(e) => updateVariant(i, "stock", Number(e.target.value))} className="w-full px-2 py-1 border border-gray-200 rounded text-xs text-right focus:outline-none focus:border-varkaya-primary" min="0" />
                      </td>
                      <td className="p-2">
                        <input type="number" value={v.price ?? ""} onChange={(e) => updateVariant(i, "price", e.target.value ? Number(e.target.value) : null)} placeholder="—" className="w-full px-2 py-1 border border-gray-200 rounded text-xs text-right focus:outline-none focus:border-varkaya-primary" min="0" />
                      </td>
                      <td className="p-2">
                        <button onClick={() => removeVariant(i)} className="p-1 rounded hover:bg-red-50">
                          <Trash2 size={12} className="text-red-400" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {product.variants.length === 0 && (
            <p className="text-xs text-gray-400 py-4 text-center">No variants yet. Add sizes and colors above.</p>
          )}
        </section>

        {/* Save */}
        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving || !product.name}
            className="px-6 py-2.5 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
          >
            <Save size={14} /> {saving ? "Saving..." : productSlug ? "Update Product" : "Create Product"}
          </button>
          <button
            onClick={() => router.push("/products")}
            className="px-6 py-2.5 bg-gray-100 text-gray-600 text-sm rounded hover:bg-gray-200"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
