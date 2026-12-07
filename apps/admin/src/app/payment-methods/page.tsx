"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Save, GripVertical } from "lucide-react";

interface PaymentMethod {
  id: string;
  method: string;
  label: string;
  icon: string | null;
  enabled: boolean;
  order: number;
}

const methodIcons: Record<string, string> = {
  card: "💳",
  jazzcash: "📱",
  easypaisa: "📲",
  cod: "🏠",
};

export default function PaymentMethodsPage() {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);

  useEffect(() => {
    api<PaymentMethod[]>("/api/content/payment-methods").then(setMethods);
  }, []);

  async function toggleEnabled(method: PaymentMethod) {
    const updated = { ...method, enabled: !method.enabled };
    await api(`/api/admin/content/payment-methods/${method.id}`, {
      method: "PUT",
      body: JSON.stringify({ enabled: updated.enabled }),
    });
    setMethods((prev) => prev.map((m) => (m.id === method.id ? updated : m)));
  }

  async function updateLabel(method: PaymentMethod, label: string) {
    await api(`/api/admin/content/payment-methods/${method.id}`, {
      method: "PUT",
      body: JSON.stringify({ label }),
    });
    setMethods((prev) => prev.map((m) => (m.id === method.id ? { ...m, label } : m)));
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Payment Methods</h1>
        <p className="text-sm text-gray-500 mt-1">
          Enable or disable payment methods shown at checkout. Reorder to set display priority.
        </p>
      </div>

      <div className="space-y-3">
        {methods.map((method) => (
          <div
            key={method.id}
            className={`bg-white rounded-lg border p-5 flex items-center gap-4 transition-opacity ${
              method.enabled ? "border-gray-100" : "border-gray-100 opacity-50"
            }`}
          >
            <GripVertical size={16} className="text-gray-300 cursor-grab" />
            <span className="text-2xl">{methodIcons[method.method] || "💰"}</span>
            <div className="flex-1">
              <input
                type="text"
                value={method.label}
                onChange={(e) =>
                  setMethods((prev) =>
                    prev.map((m) => (m.id === method.id ? { ...m, label: e.target.value } : m))
                  )
                }
                className="text-sm font-medium text-varkaya-dark bg-transparent border-0 focus:outline-none focus:border-b focus:border-varkaya-primary w-full"
              />
              <div className="text-xs text-gray-400 mt-0.5">{method.method}</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={method.enabled}
                onChange={() => toggleEnabled(method)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-varkaya-primary"></div>
            </label>
            <button
              onClick={() => updateLabel(method.id, method.label)}
              className="p-1.5 rounded hover:bg-gray-50"
            >
              <Save size={14} className="text-gray-400" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
