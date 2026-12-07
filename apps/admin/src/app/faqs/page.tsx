"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Trash2, Save, ChevronDown, ChevronRight } from "lucide-react";

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  order: number;
  categoryId: string;
}

interface FaqCategory {
  id: string;
  name: string;
  icon: string | null;
  order: number;
  items: FaqEntry[];
}

export default function FaqsPage() {
  const [categories, setCategories] = useState<FaqCategory[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [editingEntry, setEditingEntry] = useState<string | null>(null);
  const [entryForm, setEntryForm] = useState({ question: "", answer: "" });
  const [newCatName, setNewCatName] = useState("");

  useEffect(() => {
    api<FaqCategory[]>("/api/content/faqs").then((cats) => {
      setCategories(cats);
      setExpanded(new Set(cats.map((c) => c.id)));
    });
  }, []);

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function addCategory() {
    if (!newCatName.trim()) return;
    const cat = await api<FaqCategory>("/api/admin/content/faqs/categories", {
      method: "POST",
      body: JSON.stringify({ name: newCatName.trim(), order: categories.length }),
    });
    setCategories([...categories, { ...cat, items: [] }]);
    setExpanded((prev) => new Set([...prev, cat.id]));
    setNewCatName("");
  }

  async function addEntry(categoryId: string) {
    const entries = categories.find((c) => c.id === categoryId)?.items || [];
    const entry = await api<FaqEntry>("/api/admin/content/faqs/entries", {
      method: "POST",
      body: JSON.stringify({
        question: "New question?",
        answer: "Answer here...",
        order: entries.length,
        categoryId,
      }),
    });
    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, items: [...c.items, entry] } : c))
    );
    startEditEntry(entry);
  }

  function startEditEntry(entry: FaqEntry) {
    setEditingEntry(entry.id);
    setEntryForm({ question: entry.question, answer: entry.answer });
  }

  async function saveEntry(entryId: string) {
    await api(`/api/admin/content/faqs/entries/${entryId}`, {
      method: "PUT",
      body: JSON.stringify(entryForm),
    });
    setCategories((prev) =>
      prev.map((c) => ({
        ...c,
        items: c.items.map((e) =>
          e.id === entryId ? { ...e, ...entryForm } : e
        ),
      }))
    );
    setEditingEntry(null);
  }

  async function deleteEntry(entryId: string) {
    await api(`/api/admin/content/faqs/entries/${entryId}`, { method: "DELETE" });
    setCategories((prev) =>
      prev.map((c) => ({ ...c, items: c.items.filter((e) => e.id !== entryId) }))
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">FAQs</h1>
        <p className="text-sm text-gray-500 mt-1">Manage frequently asked questions displayed on the storefront.</p>
      </div>

      {/* Add Category */}
      <div className="flex gap-2 mb-6">
        <input
          type="text"
          value={newCatName}
          onChange={(e) => setNewCatName(e.target.value)}
          placeholder="New category name..."
          className="flex-1 px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
          onKeyDown={(e) => { if (e.key === "Enter") addCategory(); }}
        />
        <button
          onClick={addCategory}
          disabled={!newCatName.trim()}
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
        >
          <Plus size={14} /> Add Category
        </button>
      </div>

      <div className="space-y-4">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white rounded-lg border border-gray-100 overflow-hidden">
            <div
              onClick={() => toggleExpanded(cat.id)}
              className="w-full flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                {expanded.has(cat.id) ? (
                  <ChevronDown size={14} className="text-gray-400" />
                ) : (
                  <ChevronRight size={14} className="text-gray-400" />
                )}
                <h3 className="text-sm font-medium text-varkaya-dark">{cat.name}</h3>
                <span className="text-xs text-gray-400">{cat.items.length} questions</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); addEntry(cat.id); }}
                className="text-xs text-varkaya-primary hover:underline flex items-center gap-1"
              >
                <Plus size={12} /> Add Question
              </button>
            </div>

            {expanded.has(cat.id) && (
              <div className="border-t border-gray-100">
                {cat.items.map((entry) => (
                  <div key={entry.id} className="border-b border-gray-50 last:border-0">
                    {editingEntry === entry.id ? (
                      <div className="p-4 space-y-3">
                        <div>
                          <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Question</label>
                          <input
                            type="text"
                            value={entryForm.question}
                            onChange={(e) => setEntryForm({ ...entryForm, question: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Answer</label>
                          <textarea
                            value={entryForm.answer}
                            onChange={(e) => setEntryForm({ ...entryForm, answer: e.target.value })}
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary resize-none"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => saveEntry(entry.id)}
                            className="px-3 py-1.5 bg-varkaya-primary text-white text-xs rounded flex items-center gap-1.5 hover:opacity-90"
                          >
                            <Save size={12} /> Save
                          </button>
                          <button
                            onClick={() => setEditingEntry(null)}
                            className="px-3 py-1.5 bg-gray-100 text-gray-600 text-xs rounded hover:bg-gray-200"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-varkaya-dark">{entry.question}</div>
                          <div className="text-xs text-gray-500 mt-1 line-clamp-2">{entry.answer}</div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => startEditEntry(entry)}
                            className="p-1.5 rounded hover:bg-gray-50"
                          >
                            <Save size={12} className="text-gray-400" />
                          </button>
                          <button
                            onClick={() => deleteEntry(entry.id)}
                            className="p-1.5 rounded hover:bg-red-50"
                          >
                            <Trash2 size={12} className="text-red-400" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {cat.items.length === 0 && (
                  <div className="p-4 text-center text-xs text-gray-400">
                    No questions yet. Add one above.
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {categories.length === 0 && (
        <div className="text-center py-12 text-gray-400 text-sm">
          No FAQ categories yet. Create one to get started.
        </div>
      )}
    </div>
  );
}
