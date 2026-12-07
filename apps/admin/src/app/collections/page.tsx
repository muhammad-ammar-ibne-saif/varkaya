"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Star, Trash2, Save } from "lucide-react";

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

  useEffect(() => {
    api<Collection[]>("/api/content/collections").then(setCollections);
  }, []);

  async function toggleFeatured(col: Collection) {
    await api(`/api/admin/content/collections/${col.id}`, {
      method: "PUT",
      body: JSON.stringify({ featured: !col.featured }),
    });
    setCollections((prev) =>
      prev.map((c) => (c.id === col.id ? { ...c, featured: !c.featured } : c))
    );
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
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Collections</h1>
          <p className="text-sm text-gray-500 mt-1">Curate and manage fashion collections displayed on the storefront.</p>
        </div>
        <button
          onClick={addCollection}
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={14} /> Add Collection
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {collections.map((col) => (
          <div key={col.id} className="bg-white rounded-lg border border-gray-100 overflow-hidden">
            <div
              className="h-32 bg-gray-100 bg-cover bg-center"
              style={{ backgroundImage: col.imageUrl ? `url(${col.imageUrl})` : undefined }}
            />
            <div className="p-4">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-sm font-medium text-varkaya-dark">{col.name}</h3>
                <button onClick={() => toggleFeatured(col)}>
                  <Star
                    size={14}
                    className={col.featured ? "text-varkaya-gold fill-varkaya-gold" : "text-gray-300"}
                  />
                </button>
              </div>
              <div className="text-xs text-gray-400">{col._count.products} products · /{col.slug}</div>
              {col.description && <p className="text-xs text-gray-500 mt-2 line-clamp-2">{col.description}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
