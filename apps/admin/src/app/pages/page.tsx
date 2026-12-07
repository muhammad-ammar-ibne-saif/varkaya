"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Save, FileText } from "lucide-react";

interface PolicyPage {
  slug: string;
  title: string;
  content: string;
  version: number;
  lastUpdated: string | null;
}

const policyPages = [
  { slug: "privacy", title: "Privacy Policy" },
  { slug: "terms", title: "Terms & Conditions" },
  { slug: "refund", title: "Refund & Exchange Policy" },
  { slug: "shipping", title: "Shipping Policy" },
];

export default function PolicyPagesPage() {
  const [activePage, setActivePage] = useState("privacy");
  const [page, setPage] = useState<PolicyPage | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPage(null);
    api<PolicyPage>(`/api/content/pages/${activePage}`).then(setPage).catch(() => {
      setPage({
        slug: activePage,
        title: policyPages.find((p) => p.slug === activePage)?.title || activePage,
        content: "",
        version: 0,
        lastUpdated: null,
      });
    });
  }, [activePage]);

  async function handleSave() {
    if (!page) return;
    setSaving(true);
    await api(`/api/admin/content/pages/${page.slug}`, {
      method: "PUT",
      body: JSON.stringify({ title: page.title, content: page.content }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Policy Pages</h1>
        <p className="text-sm text-gray-500 mt-1">Manage legal and policy pages displayed on the storefront.</p>
      </div>

      <div className="flex gap-1 mb-6">
        {policyPages.map((pp) => (
          <button
            key={pp.slug}
            onClick={() => setActivePage(pp.slug)}
            className={`px-4 py-2 text-xs rounded flex items-center gap-2 ${
              activePage === pp.slug
                ? "bg-varkaya-primary text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            <FileText size={12} /> {pp.title}
          </button>
        ))}
      </div>

      {page ? (
        <div className="bg-white rounded-lg border border-gray-100 p-6 space-y-4">
          <div>
            <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Page Title</label>
            <input
              type="text"
              value={page.title}
              onChange={(e) => setPage({ ...page, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Content</label>
            <textarea
              value={page.content}
              onChange={(e) => setPage({ ...page, content: e.target.value })}
              rows={20}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary resize-none font-mono leading-relaxed"
              placeholder="Enter policy page content here. HTML is supported."
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-400">
              {page.lastUpdated
                ? `Last updated: ${new Date(page.lastUpdated).toLocaleDateString()} (v${page.version})`
                : "Not yet published"}
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              <Save size={14} /> {saving ? "Saving..." : saved ? "Saved!" : "Save Page"}
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-gray-400 text-sm">Loading...</div>
      )}
    </div>
  );
}
