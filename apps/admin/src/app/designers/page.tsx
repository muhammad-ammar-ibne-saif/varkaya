"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Trash2, Save, X, Edit } from "lucide-react";

interface Designer {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  avatarUrl: string | null;
  university: string | null;
  graduationYear: number | null;
  specialties: string | null;
  _count: { products: number };
}

export default function DesignersPage() {
  const [designers, setDesigners] = useState<Designer[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", slug: "", bio: "", avatarUrl: "", university: "", graduationYear: "", specialties: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Designer[]>("/api/content/designers").then(setDesigners);
  }, []);

  function startEdit(d: Designer) {
    setEditing(d.id);
    setForm({
      name: d.name,
      slug: d.slug,
      bio: d.bio || "",
      avatarUrl: d.avatarUrl || "",
      university: d.university || "",
      graduationYear: d.graduationYear?.toString() || "",
      specialties: d.specialties || "",
    });
  }

  async function saveEdit(id: string) {
    setSaving(true);
    const payload = {
      name: form.name,
      slug: form.slug,
      bio: form.bio || null,
      avatarUrl: form.avatarUrl || null,
      university: form.university || null,
      graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
      specialties: form.specialties || null,
    };
    const updated = await api<Designer>(`/api/admin/content/designers/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    setDesigners((prev) => prev.map((d) => (d.id === id ? { ...d, ...updated } : d)));
    setEditing(null);
    setSaving(false);
  }

  async function addDesigner() {
    const d = await api<Designer>("/api/admin/content/designers", {
      method: "POST",
      body: JSON.stringify({
        name: "New Designer",
        slug: `designer-${Date.now()}`,
      }),
    });
    setDesigners([...designers, { ...d, _count: { products: 0 } }]);
    startEdit(d);
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Designers</h1>
          <p className="text-sm text-gray-500 mt-1">Manage student designer profiles displayed on the storefront.</p>
        </div>
        <button
          onClick={addDesigner}
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={14} /> Add Designer
        </button>
      </div>

      <div className="space-y-3">
        {designers.map((d) => (
          <div key={d.id} className="bg-white rounded-lg border border-gray-100 overflow-hidden">
            {editing === d.id ? (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") })}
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
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">University</label>
                    <input
                      type="text"
                      value={form.university}
                      onChange={(e) => setForm({ ...form, university: e.target.value })}
                      placeholder="e.g. PIFD, PSFD"
                      className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Graduation Year</label>
                    <input
                      type="number"
                      value={form.graduationYear}
                      onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                      placeholder="2026"
                      className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Bio</label>
                  <textarea
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Avatar URL</label>
                    <input
                      type="text"
                      value={form.avatarUrl}
                      onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                      placeholder="/images/designers/avatar.jpg"
                      className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Specialties</label>
                    <input
                      type="text"
                      value={form.specialties}
                      onChange={(e) => setForm({ ...form, specialties: e.target.value })}
                      placeholder="Embroidery, Lawn, Formal Wear"
                      className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => saveEdit(d.id)}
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
                <div className="w-12 h-12 rounded-full bg-varkaya-primary/10 flex-shrink-0 flex items-center justify-center overflow-hidden">
                  {d.avatarUrl ? (
                    <img src={d.avatarUrl} alt={d.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-medium text-varkaya-primary">
                      {d.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-varkaya-dark">{d.name}</h3>
                  <div className="text-xs text-gray-400">
                    {d.university || "No university"} &middot; {d._count.products} products &middot; /{d.slug}
                  </div>
                  {d.specialties && <p className="text-xs text-gray-500 mt-0.5">{d.specialties}</p>}
                </div>
                <button
                  onClick={() => startEdit(d)}
                  className="p-1.5 rounded hover:bg-gray-50"
                  title="Edit"
                >
                  <Edit size={14} className="text-gray-400" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {designers.length === 0 && (
        <div className="text-center py-12 text-gray-400 text-sm">
          No designers yet. Add one to get started.
        </div>
      )}
    </div>
  );
}
