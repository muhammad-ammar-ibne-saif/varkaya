"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Search, Eye, Edit, Trash2, Cpu } from "lucide-react";
import Link from "next/link";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  status: string;
  aiTryOnEnabled: boolean;
  trending: boolean;
  images: { url: string }[];
  category: { name: string } | null;
  designer: { name: string } | null;
  variants: { size: string; stock: number }[];
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    params.set("limit", "20");
    api<{ products: Product[]; total: number }>(`/api/admin/products?${params}`).then((data) => {
      setProducts(data.products);
      setTotal(data.total);
    });
  }, [search, statusFilter]);

  async function deleteProduct(id: string) {
    if (!confirm("Delete this product? This cannot be undone.")) return;
    await api(`/api/admin/products/${id}`, { method: "DELETE" });
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setTotal((t) => t - 1);
  }

  async function toggleAiTryOn(product: Product) {
    await api(`/api/admin/products/${product.id}`, {
      method: "PUT",
      body: JSON.stringify({ aiTryOnEnabled: !product.aiTryOnEnabled }),
    });
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, aiTryOnEnabled: !p.aiTryOnEnabled } : p))
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Products</h1>
          <p className="text-sm text-gray-500 mt-1">{total} products total</p>
        </div>
        <Link
          href="/products/new"
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={14} /> Add Product
        </Link>
      </div>

      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
          />
        </div>
        <div className="flex gap-1">
          {["all", "published", "draft", "archived"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-xs rounded capitalize ${
                statusFilter === s
                  ? "bg-varkaya-primary text-white"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Product</th>
              <th className="text-left p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Category</th>
              <th className="text-left p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Designer</th>
              <th className="text-right p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Price</th>
              <th className="text-center p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Stock</th>
              <th className="text-center p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">AI Try-On</th>
              <th className="text-center p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
              <th className="text-right p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
              return (
                <tr key={product.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded bg-gray-100 bg-cover bg-center flex-shrink-0"
                        style={{ backgroundImage: product.images[0] ? `url(${product.images[0].url})` : undefined }}
                      />
                      <div>
                        <div className="font-medium text-varkaya-dark">{product.name}</div>
                        <div className="text-xs text-gray-400">{product.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-gray-600">{product.category?.name || "—"}</td>
                  <td className="p-3 text-gray-600">{product.designer?.name || "—"}</td>
                  <td className="p-3 text-right">
                    <span className="text-varkaya-dark font-medium">Rs. {Number(product.price).toLocaleString()}</span>
                    {product.compareAtPrice && (
                      <span className="text-xs text-gray-400 line-through ml-1">
                        Rs. {Number(product.compareAtPrice).toLocaleString()}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-center">{totalStock}</td>
                  <td className="p-3 text-center">
                    <button onClick={() => toggleAiTryOn(product)} className="inline-flex">
                      <Cpu
                        size={16}
                        className={product.aiTryOnEnabled ? "text-varkaya-primary" : "text-gray-300"}
                      />
                    </button>
                  </td>
                  <td className="p-3 text-center">
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full ${
                        product.status === "published"
                          ? "bg-green-50 text-green-700"
                          : product.status === "draft"
                          ? "bg-yellow-50 text-yellow-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {product.status}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <a href={`http://localhost:3000/products/${product.slug}`} target="_blank" className="p-1.5 rounded hover:bg-gray-100" title="View on storefront">
                        <Eye size={14} className="text-gray-400" />
                      </a>
                      <Link href={`/products/${product.slug}`} className="p-1.5 rounded hover:bg-gray-100" title="Edit">
                        <Edit size={14} className="text-gray-400" />
                      </Link>
                      <button onClick={() => deleteProduct(product.id)} className="p-1.5 rounded hover:bg-red-50" title="Delete">
                        <Trash2 size={14} className="text-red-400" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {products.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">No products found.</div>
        )}
      </div>
    </div>
  );
}
