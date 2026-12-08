"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Package, AlertTriangle, XCircle, CheckCircle, Save } from "lucide-react";

interface InventorySummary { totalStock: number; lowStock: number; outOfStock: number; totalProducts: number; totalVariants: number }
interface Variant { id: string; size: string | null; color: string | null; stock: number; sku: string | null }
interface InventoryProduct {
  id: string; name: string; status: string; totalStock: number; stockStatus: string;
  lowStockCount: number; outOfStockCount: number;
  variants: Variant[];
  images: { url: string }[];
}

export default function InventoryPage() {
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [filter, setFilter] = useState<"all" | "low_stock" | "out_of_stock">("all");
  const [editingStock, setEditingStock] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<InventorySummary>("/api/admin/inventory/summary").then(setSummary).catch(() => {});
  }, []);

  useEffect(() => {
    const params = filter !== "all" ? `?status=${filter}` : "";
    api<{ products: InventoryProduct[] }>(`/api/admin/inventory${params}`).then((d) => setProducts(d.products)).catch(() => {});
  }, [filter]);

  function handleStockChange(variantId: string, value: string) {
    const num = parseInt(value, 10);
    if (!isNaN(num) && num >= 0) {
      setEditingStock((prev) => ({ ...prev, [variantId]: num }));
    }
  }

  async function saveChanges() {
    const updates = Object.entries(editingStock).map(([variantId, stock]) => ({ variantId, stock }));
    if (updates.length === 0) return;
    setSaving(true);
    try {
      await api("/api/admin/inventory/bulk", { method: "PUT", body: JSON.stringify({ updates }), headers: { "Content-Type": "application/json" } });
      setEditingStock({});
      const params = filter !== "all" ? `?status=${filter}` : "";
      const data = await api<{ products: InventoryProduct[] }>(`/api/admin/inventory${params}`);
      setProducts(data.products);
      const s = await api<InventorySummary>("/api/admin/inventory/summary");
      setSummary(s);
    } catch {
      alert("Failed to save stock changes");
    } finally {
      setSaving(false);
    }
  }

  const hasChanges = Object.keys(editingStock).length > 0;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Inventory</h1>
          <p className="text-sm text-gray-500 mt-1">Track and manage product stock levels</p>
        </div>
        {hasChanges && (
          <button onClick={saveChanges} disabled={saving} className="flex items-center gap-2 px-5 py-2.5 bg-varkaya-primary text-white text-xs tracking-wider uppercase font-semibold hover:opacity-90 disabled:opacity-50 rounded-lg">
            <Save size={14} />
            {saving ? "Saving..." : `Save ${Object.keys(editingStock).length} Changes`}
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-5 mb-8">
        {[
          { label: "Total Stock", value: summary?.totalStock.toLocaleString() || "—", icon: Package, color: "bg-blue-600" },
          { label: "Low Stock Variants", value: summary?.lowStock.toString() || "—", icon: AlertTriangle, color: "bg-amber-500" },
          { label: "Out of Stock", value: summary?.outOfStock.toString() || "—", icon: XCircle, color: "bg-red-500" },
          { label: "Total Products", value: summary?.totalProducts.toString() || "—", icon: CheckCircle, color: "bg-varkaya-green" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-lg border border-gray-100 p-5 flex items-start gap-4">
              <div className={`${card.color} w-10 h-10 rounded-lg flex items-center justify-center`}>
                <Icon size={20} className="text-white" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">{card.label}</div>
                <div className="text-2xl font-semibold text-varkaya-dark mt-0.5">{card.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1 w-fit">
        {[
          { key: "all" as const, label: "All Products" },
          { key: "low_stock" as const, label: "Low Stock" },
          { key: "out_of_stock" as const, label: "Out of Stock" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors ${filter === tab.key ? "bg-white text-varkaya-dark shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Product Stock Table */}
      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              <th className="text-left text-[10px] font-semibold tracking-wider uppercase text-gray-400 p-4">Product</th>
              <th className="text-left text-[10px] font-semibold tracking-wider uppercase text-gray-400 p-4">Status</th>
              <th className="text-left text-[10px] font-semibold tracking-wider uppercase text-gray-400 p-4">Total Stock</th>
              <th className="text-left text-[10px] font-semibold tracking-wider uppercase text-gray-400 p-4">Variants</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                      {product.images[0] && <img src={`http://localhost:4000${product.images[0].url}`} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <span className="text-sm font-medium text-varkaya-dark">{product.name}</span>
                  </div>
                </td>
                <td className="p-4">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    product.stockStatus === "in_stock" ? "bg-green-50 text-green-700" :
                    product.stockStatus === "low_stock" ? "bg-amber-50 text-amber-700" :
                    "bg-red-50 text-red-700"
                  }`}>
                    {product.stockStatus === "in_stock" ? "In Stock" : product.stockStatus === "low_stock" ? "Low Stock" : "Out of Stock"}
                  </span>
                </td>
                <td className="p-4 text-sm font-semibold text-varkaya-dark">{product.totalStock}</td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <div key={v.id} className="flex items-center gap-1.5 text-xs">
                        <span className="text-gray-400">
                          {[v.size, v.color].filter(Boolean).join(" / ") || "Default"}:
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={editingStock[v.id] ?? v.stock}
                          onChange={(e) => handleStockChange(v.id, e.target.value)}
                          className={`w-16 px-2 py-1 border rounded text-center text-xs ${
                            editingStock[v.id] !== undefined ? "border-varkaya-primary bg-varkaya-primary/5" :
                            v.stock === 0 ? "border-red-200 bg-red-50 text-red-700" :
                            v.stock <= 5 ? "border-amber-200 bg-amber-50 text-amber-700" :
                            "border-gray-200"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && (
          <div className="text-center py-12 text-sm text-gray-400">No products found</div>
        )}
      </div>
    </div>
  );
}
