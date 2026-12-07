"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Star, Trash2, Save, X, Edit, ChevronDown, ChevronUp } from "lucide-react";

interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  featured: boolean;
  order: number;
  _count: { products: number };
}

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", description: "", imageUrl: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Collection[]>("/api/content/collections").then(setCollections);
  }, []);

  function startEdit(col: Collection) {
    setEditing(col.id);
    setForm({
      name: col.name,
      slug: col.slug,
      description: col.description || "",
      imageUrl: col.imageUrl || "",
    });
  }

  async function saveEdit(id: string) {
    setSaving(true);
    const updated = await api<Collection>(`/api/admin/content/collections/${id}`, {
      method: "PUT",
      body: JSON.stringify(form),
    });
    setCollections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
    );
    setEditing(null);
    setSaving(false);
  }

  async function toggleFeatured(col: Collection) {
    await api(`/api/admin/content/collections/${col.id}`, {
      method: "PUT",
      body: JSON.stringify({ featured: !col.featured }),
    });
    setCollections((prev) =>
      prev.map((c) => (c.id === col.id ? { ...c, featured: !c.featured } : c))
    );
  }

  async function deleteCollection(id: string) {
    if (!confirm("Delete this collection? Products will be unlinked but not deleted.")) return;
    await api(`/api/admin/content/collections/${id}`, { method: "DELETE" });
    setCollections((prev) => prev.filter((c) => c.id !== id));
  }

  async function addCollection() {
    const col = await api<Collection>("/api/admin/content/collections", {
      method: "POST",
      body: JSON.stringify({
        name: "New Collection",
        slug: `new-collection-${Date.now()}`,
        order: collections.length,
      }),
    });
    setCollections([...collections, { ...col, _count: { products: 0 } }]);
    startEdit(col);
  }

  async function moveCollection(index: number, direction: "up" | "down") {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= collections.length) return;
    const newCols = [...collections];
    [newCols[index], newCols[target]] = [newCols[target], newCols[index]];
    const reordered = newCols.map((c, i) => ({ ...c, order: i }));
    setCollections(reordered);
    for (const c of reordered) {
      await api(`/api/admin/content/collections/${c.id}`, {
        method: "PUT",
        body: JSON.stringify({ order: c.order }),
      });
    }
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Collections</h1>
          <p className="text-sm text-gray-500 mt-1">
            Curate and manage fashion collections displayed on the storefront.
          </p>
        </div>
        <button
          onClick={addCollection}
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={14} /> Add Collection
        </button>
      </div>

      <div className="space-y-3">
        {collections.map((col, i) => (
          <div key={col.id} className="bg-white rounded-lg border border-gray-100 overflow-hidden">
            {editing === col.id ? (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => {
                        setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") });
                      }}
                      className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Slug</label>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded text-sm font-mono focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary resize-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Image URL</label>
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="/images/collection-cover.jpg"
                    className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => saveEdit(col.id)}
                    disabled={saving}
                    className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
                  >
                    <Save size={14} /> {saving ? "Saving..." : "Save"}
                  </button>
                  <button
                    onClick={() => setEditing(null)}
                    className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded flex items-center gap-2 hover:bg-gray-200"
                  >
                    <X size={14} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 p-4">
                <div className="flex flex-col gap-0.5">
                  <button
                    onClick={() => moveCollection(i, "up")}
                    disabled={i === 0}
                    className="text-gray-300 hover:text-gray-600 disabled:opacity-30"
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    onClick={() => moveCollection(i, "down")}
                    disabled={i === collections.length - 1}
                    className="text-gray-300 hover:text-gray-600 disabled:opacity-30"
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>
                <div
                  className="w-20 h-14 rounded bg-gray-100 flex-shrink-0 bg-cover bg-center"
                  style={{ backgroundImage: col.imageUrl ? `url(${col.imageUrl})` : undefined }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-varkaya-dark">{col.name}</h3>
                    {col.featured && (
                      <Star size={12} className="text-varkaya-gold fill-varkaya-gold" />
                    )}
                  </div>
                  <div className="text-xs text-gray-400">
                    {col._count.products} products &middot; /{col.slug}
                  </div>
                  {col.description && (
                    <p className="text-xs text-gray-500 mt-1 truncate">{col.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleFeatured(col)}
                    className="p-1.5 rounded hover:bg-gray-50"
                    title={col.featured ? "Unfeature" : "Feature"}
                  >
                    <Star
                      size={14}
                      className={col.featured ? "text-varkaya-gold fill-varkaya-gold" : "text-gray-300"}
                    />
                  </button>
                  <button
                    onClick={() => startEdit(col)}
                    className="p-1.5 rounded hover:bg-gray-50"
                    title="Edit"
                  >
                    <Edit size={14} className="text-gray-400" />
                  </button>
                  <button
                    onClick={() => deleteCollection(col.id)}
                    className="p-1.5 rounded hover:bg-red-50"
                    title="Delete"
                  >
                    <Trash2 size={14} className="text-red-400" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {collections.length === 0 && (
        <div className="text-center py-12 text-gray-400 text-sm">
          No collections yet. Create one to get started.
        </div>
      )}
    </div>
  );
}
