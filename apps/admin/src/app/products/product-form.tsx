"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Save, ArrowLeft, Plus, Trash2 } from "lucide-react";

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
  fabric: string;
  careInstructions: string;
  images: ImageEntry[];
  variants: Variant[];
}

const emptyProduct: ProductData = {
  name: "", slug: "", description: "", price: 0, compareAtPrice: null,
  status: "draft", categoryId: "", designerId: "", aiTryOnEnabled: false,
  trending: false, fabric: "", careInstructions: "",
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

  async function handleSave() {
    setSaving(true);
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
      fabric: product.fabric,
      careInstructions: product.careInstructions,
      images: product.images.filter((img) => img.url),
      variants: product.variants.filter((v) => v.size),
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
    setSaving(false);
    router.push("/products");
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

      <div className="space-y-6">
        {/* Basic Info */}
        <section className="bg-white rounded-lg border border-gray-100 p-6">
          <h2 className="text-sm font-medium text-varkaya-dark mb-4">Basic Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Product Name</label>
              <input
                type="text"
                value={product.name}
                onChange={(e) => updateField("name", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Slug</label>
              <input
                type="text"
                value={product.slug}
                onChange={(e) => updateField("slug", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm font-mono focus:outline-none focus:border-varkaya-primary"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Description</label>
              <textarea
                value={product.description}
                onChange={(e) => updateField("description", e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary resize-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Fabric</label>
              <input
                type="text"
                value={product.fabric}
                onChange={(e) => updateField("fabric", e.target.value)}
                placeholder="e.g. 100% Pure Cotton Lawn"
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Care Instructions</label>
              <input
                type="text"
                value={product.careInstructions}
                onChange={(e) => updateField("careInstructions", e.target.value)}
                placeholder="e.g. Dry clean recommended"
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              />
            </div>
          </div>
        </section>

        {/* Pricing & Status */}
        <section className="bg-white rounded-lg border border-gray-100 p-6">
          <h2 className="text-sm font-medium text-varkaya-dark mb-4">Pricing & Status</h2>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Price (Rs.)</label>
              <input
                type="number"
                value={product.price}
                onChange={(e) => updateField("price", Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Compare At Price</label>
              <input
                type="number"
                value={product.compareAtPrice || ""}
                onChange={(e) => updateField("compareAtPrice", e.target.value ? Number(e.target.value) : null)}
                placeholder="Original price"
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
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
            </div>
          </div>
        </section>

        {/* Images */}
        <section className="bg-white rounded-lg border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-varkaya-dark">Images</h2>
            <button onClick={addImage} className="text-xs text-varkaya-primary flex items-center gap-1 hover:underline">
              <Plus size={12} /> Add Image
            </button>
          </div>
          <div className="space-y-3">
            {product.images.map((img, i) => (
              <div key={i} className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded bg-gray-100 flex-shrink-0 bg-cover bg-center"
                  style={{ backgroundImage: img.url ? `url(${img.url})` : undefined }}
                />
                <input
                  type="text"
                  value={img.url}
                  onChange={(e) => updateImage(i, "url", e.target.value)}
                  placeholder="Image URL"
                  className="flex-1 px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                />
                <input
                  type="text"
                  value={img.alt}
                  onChange={(e) => updateImage(i, "alt", e.target.value)}
                  placeholder="Alt text"
                  className="w-40 px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                />
                <button onClick={() => removeImage(i)} className="p-1.5 rounded hover:bg-red-50">
                  <Trash2 size={14} className="text-red-400" />
                </button>
              </div>
            ))}
            {product.images.length === 0 && (
              <p className="text-xs text-gray-400 py-4 text-center">No images yet. Add one above.</p>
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
                        <input
                          type="text"
                          value={v.size}
                          onChange={(e) => updateVariant(i, "size", e.target.value)}
                          placeholder="S, M, L..."
                          className="w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-varkaya-primary"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={v.color}
                          onChange={(e) => updateVariant(i, "color", e.target.value)}
                          placeholder="Color name"
                          className="w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-varkaya-primary"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="color"
                          value={v.colorHex}
                          onChange={(e) => updateVariant(i, "colorHex", e.target.value)}
                          className="w-6 h-6 rounded border border-gray-200 cursor-pointer"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={v.sku}
                          onChange={(e) => updateVariant(i, "sku", e.target.value)}
                          placeholder="SKU"
                          className="w-full px-2 py-1 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-varkaya-primary"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={v.stock}
                          onChange={(e) => updateVariant(i, "stock", Number(e.target.value))}
                          className="w-full px-2 py-1 border border-gray-200 rounded text-xs text-right focus:outline-none focus:border-varkaya-primary"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={v.price ?? ""}
                          onChange={(e) => updateVariant(i, "price", e.target.value ? Number(e.target.value) : null)}
                          placeholder="—"
                          className="w-full px-2 py-1 border border-gray-200 rounded text-xs text-right focus:outline-none focus:border-varkaya-primary"
                        />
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
