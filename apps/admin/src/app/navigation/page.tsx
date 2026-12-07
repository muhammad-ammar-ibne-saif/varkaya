"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Trash2, Save, GripVertical } from "lucide-react";

interface NavItem {
  id: string;
  label: string;
  href: string;
  order: number;
  location: string;
  visible: boolean;
}

export default function NavigationPage() {
  const [items, setItems] = useState<NavItem[]>([]);
  const [location, setLocation] = useState("header");

  useEffect(() => {
    api<NavItem[]>("/api/content/navigation/all").then(setItems);
  }, []);

  const filtered = items.filter((i) => i.location === location);

  async function addItem() {
    const item = await api<NavItem>("/api/admin/content/navigation", {
      method: "POST",
      body: JSON.stringify({
        label: "New Link",
        href: "/",
        order: filtered.length,
        location,
        visible: true,
      }),
    });
    setItems([...items, item]);
  }

  async function updateItem(id: string, data: Partial<NavItem>) {
    await api(`/api/admin/content/navigation/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...data } : i)));
  }

  async function deleteItem(id: string) {
    await api(`/api/admin/content/navigation/${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Navigation</h1>
          <p className="text-sm text-gray-500 mt-1">Manage header, footer, and mobile navigation links.</p>
        </div>
        <button
          onClick={addItem}
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={14} /> Add Link
        </button>
      </div>

      <div className="flex gap-1 mb-5">
        {["header", "footer", "mobile"].map((loc) => (
          <button
            key={loc}
            onClick={() => setLocation(loc)}
            className={`px-3 py-1.5 text-xs rounded capitalize ${
              location === loc
                ? "bg-varkaya-primary text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            {loc}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map((item) => (
          <div key={item.id} className="bg-white rounded-lg border border-gray-100 p-4 flex items-center gap-3">
            <GripVertical size={14} className="text-gray-300" />
            <input
              type="text"
              value={item.label}
              onChange={(e) => setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, label: e.target.value } : i)))}
              className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              placeholder="Label"
            />
            <input
              type="text"
              value={item.href}
              onChange={(e) => setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, href: e.target.value } : i)))}
              className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-sm font-mono focus:outline-none focus:border-varkaya-primary"
              placeholder="/path"
            />
            <button onClick={() => updateItem(item.id, { label: item.label, href: item.href })} className="p-1.5 rounded hover:bg-gray-50">
              <Save size={14} className="text-varkaya-green" />
            </button>
            <button onClick={() => deleteItem(item.id)} className="p-1.5 rounded hover:bg-red-50">
              <Trash2 size={14} className="text-red-400" />
            </button>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">No {location} navigation items.</div>
        )}
      </div>
    </div>
  );
}
