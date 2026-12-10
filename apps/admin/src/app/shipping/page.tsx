"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Save, Truck } from "lucide-react";

interface ShippingMethod {
  id: string;
  name: string;
  price: number;
  freeAbove: number | null;
  estimatedDays: string;
  enabled: boolean;
  order: number;
}

export default function ShippingPage() {
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    api<ShippingMethod[]>("/api/admin/content/shipping-methods")
      .then(setMethods)
      .finally(() => setLoading(false));
  }, []);

  async function saveMethod(method: ShippingMethod) {
    setSaving(method.id);
    await api(`/api/admin/content/shipping-methods/${method.id}`, {
      method: "PUT",
      body: JSON.stringify({
        name: method.name,
        price: method.price,
        freeAbove: method.freeAbove,
        estimatedDays: method.estimatedDays,
        enabled: method.enabled,
      }),
    });
    setSaving(null);
  }

  function update(id: string, field: string, value: unknown) {
    setMethods(methods.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Shipping Methods</h1>
        <p className="text-sm text-gray-500 mt-1">Configure delivery options and pricing.</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm">Loading...</div>
      ) : methods.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm">No shipping methods configured</div>
      ) : (
        <div className="space-y-4">
          {methods.map((method) => (
            <div key={method.id} className="bg-white rounded-lg border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Truck size={18} className="text-varkaya-primary" />
                  <input
                    type="text"
                    value={method.name}
                    onChange={(e) => update(method.id, "name", e.target.value)}
                    className="text-lg font-medium text-varkaya-dark border-none focus:outline-none bg-transparent"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={method.enabled}
                    onChange={(e) => update(method.id, "enabled", e.target.checked)}
                    className="accent-varkaya-primary"
                  />
                  Enabled
                </label>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Price (PKR)</label>
                  <input
                    type="number"
                    value={method.price}
                    onChange={(e) => update(method.id, "price", Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Free Above (PKR)</label>
                  <input
                    type="number"
                    value={method.freeAbove ?? ""}
                    onChange={(e) => update(method.id, "freeAbove", e.target.value ? Number(e.target.value) : null)}
                    placeholder="No free threshold"
                    className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Estimated Days</label>
                  <input
                    type="text"
                    value={method.estimatedDays}
                    onChange={(e) => update(method.id, "estimatedDays", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                  />
                </div>
              </div>
              <button
                onClick={() => saveMethod(method)}
                className="mt-4 px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
              >
                <Save size={14} /> {saving === method.id ? "Saving..." : "Save"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
