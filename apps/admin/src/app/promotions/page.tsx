"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Save, Tags, Trash2 } from "lucide-react";

interface Promotion {
  id: string;
  code: string;
  type: string;
  value: number;
  minOrder: number | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  expiresAt: string | null;
}

export default function PromotionsPage() {
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [newPromo, setNewPromo] = useState({ code: "", type: "percentage", value: 10, minOrder: "", maxUses: "", active: true, expiresAt: "" });

  useEffect(() => {
    api<Promotion[]>("/api/admin/content/promotions")
      .then(setPromos)
      .finally(() => setLoading(false));
  }, []);

  async function createPromo() {
    const data = {
      code: newPromo.code.toUpperCase(),
      type: newPromo.type,
      value: newPromo.value,
      minOrder: newPromo.minOrder ? Number(newPromo.minOrder) : null,
      maxUses: newPromo.maxUses ? Number(newPromo.maxUses) : null,
      active: newPromo.active,
      expiresAt: newPromo.expiresAt || null,
    };
    const promo = await api<Promotion>("/api/admin/content/promotions", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setPromos([promo, ...promos]);
    setShowNew(false);
    setNewPromo({ code: "", type: "percentage", value: 10, minOrder: "", maxUses: "", active: true, expiresAt: "" });
  }

  async function toggleActive(id: string, active: boolean) {
    await api(`/api/admin/content/promotions/${id}`, {
      method: "PUT",
      body: JSON.stringify({ active }),
    });
    setPromos(promos.map((p) => (p.id === id ? { ...p, active } : p)));
  }

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Promotions</h1>
          <p className="text-sm text-gray-500 mt-1">Manage discount codes and offers.</p>
        </div>
        <button
          onClick={() => setShowNew(!showNew)}
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={14} /> New Promo Code
        </button>
      </div>

      {showNew && (
        <div className="bg-white rounded-lg border border-gray-100 p-6 mb-6">
          <h2 className="text-lg font-medium text-varkaya-dark mb-4">Create Promo Code</h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Code</label>
              <input
                type="text"
                value={newPromo.code}
                onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value })}
                placeholder="WELCOME20"
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Type</label>
              <select
                value={newPromo.type}
                onChange={(e) => setNewPromo({ ...newPromo, type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (PKR)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Value</label>
              <input
                type="number"
                value={newPromo.value}
                onChange={(e) => setNewPromo({ ...newPromo, value: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Min Order (PKR)</label>
              <input
                type="number"
                value={newPromo.minOrder}
                onChange={(e) => setNewPromo({ ...newPromo, minOrder: e.target.value })}
                placeholder="No minimum"
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Max Uses</label>
              <input
                type="number"
                value={newPromo.maxUses}
                onChange={(e) => setNewPromo({ ...newPromo, maxUses: e.target.value })}
                placeholder="Unlimited"
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Expires At</label>
              <input
                type="date"
                value={newPromo.expiresAt}
                onChange={(e) => setNewPromo({ ...newPromo, expiresAt: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              />
            </div>
          </div>
          <button
            onClick={createPromo}
            className="mt-4 px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
          >
            <Save size={14} /> Create Code
          </button>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wider">
              <th className="text-left px-6 py-3">Code</th>
              <th className="text-left px-6 py-3">Discount</th>
              <th className="text-left px-6 py-3">Min Order</th>
              <th className="text-left px-6 py-3">Usage</th>
              <th className="text-left px-6 py-3">Expires</th>
              <th className="text-left px-6 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400 text-sm">Loading...</td></tr>
            ) : promos.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400 text-sm">No promotions yet</td></tr>
            ) : promos.map((p) => (
              <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-6 py-3 text-sm font-mono font-medium text-varkaya-dark flex items-center gap-2">
                  <Tags size={14} className="text-varkaya-primary" />
                  {p.code}
                </td>
                <td className="px-6 py-3 text-sm text-gray-600">
                  {p.type === "percentage" ? `${p.value}%` : `PKR ${p.value}`}
                </td>
                <td className="px-6 py-3 text-sm text-gray-600">
                  {p.minOrder ? `PKR ${p.minOrder}` : "—"}
                </td>
                <td className="px-6 py-3 text-sm text-gray-600">
                  {p.usedCount}{p.maxUses ? ` / ${p.maxUses}` : ""}
                </td>
                <td className="px-6 py-3 text-sm text-gray-500">
                  {p.expiresAt ? new Date(p.expiresAt).toLocaleDateString() : "Never"}
                </td>
                <td className="px-6 py-3">
                  <button
                    onClick={() => toggleActive(p.id, !p.active)}
                    className={`text-xs px-2 py-0.5 rounded-full ${p.active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
                  >
                    {p.active ? "Active" : "Inactive"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
