"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Save } from "lucide-react";

export default function SiteSettingsPage() {
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Record<string, unknown>>("/api/content/settings").then(setSettings);
  }, []);

  const brandName = (settings.brand_name as string) || "";
  const tagline = (settings.tagline as string) || "";
  const logoUrl = (settings.logo_url as string) || "";
  const colors = (settings.colors as Record<string, string>) || {};
  const fonts = (settings.fonts as Record<string, string>) || {};
  const seo = (settings.seo as Record<string, string>) || {};

  async function save(key: string, value: unknown) {
    setSaving(true);
    await api(`/api/admin/content/settings/${key}`, { method: "PUT", body: JSON.stringify({ value }) });
    setSaving(false);
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Site Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Control your brand identity, colors, and global site configuration.</p>
        </div>
      </div>

      {/* Brand Identity */}
      <section className="bg-white rounded-lg border border-gray-100 p-6 mb-6">
        <h2 className="text-lg font-medium text-varkaya-dark mb-4">Brand Identity</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Brand Name</label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Logo URL</label>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
            />
          </div>
        </div>
        <button
          onClick={() => {
            save("brand_name", brandName);
            save("tagline", tagline);
            save("logo_url", logoUrl);
          }}
          className="mt-4 px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Save size={14} /> {saving ? "Saving..." : "Save Identity"}
        </button>
      </section>

      {/* Colors */}
      <section id="colors" className="bg-white rounded-lg border border-gray-100 p-6 mb-6">
        <h2 className="text-lg font-medium text-varkaya-dark mb-4">Brand Colors</h2>
        <div className="grid grid-cols-4 gap-4">
          {Object.entries(colors).map(([key, value]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">{key}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={value}
                  onChange={(e) => setSettings({ ...settings, colors: { ...colors, [key]: e.target.value } })}
                  className="w-8 h-8 rounded border border-gray-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setSettings({ ...settings, colors: { ...colors, [key]: e.target.value } })}
                  className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-varkaya-primary"
                />
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={() => save("colors", colors)}
          className="mt-4 px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Save size={14} /> Save Colors
        </button>
      </section>

      {/* Typography */}
      <section className="bg-white rounded-lg border border-gray-100 p-6 mb-6">
        <h2 className="text-lg font-medium text-varkaya-dark mb-4">Typography</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Heading Font</label>
            <input
              type="text"
              value={fonts.heading || ""}
              onChange={(e) => setSettings({ ...settings, fonts: { ...fonts, heading: e.target.value } })}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
            />
            <span className="text-[11px] text-gray-400 mt-1 block font-heading text-xl" style={{ fontFamily: fonts.heading }}>
              Preview: {brandName || "VARKAYA"}
            </span>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Body Font</label>
            <input
              type="text"
              value={fonts.body || ""}
              onChange={(e) => setSettings({ ...settings, fonts: { ...fonts, body: e.target.value } })}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
            />
          </div>
        </div>
        <button
          onClick={() => save("fonts", fonts)}
          className="mt-4 px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Save size={14} /> Save Fonts
        </button>
      </section>

      {/* SEO */}
      <section className="bg-white rounded-lg border border-gray-100 p-6">
        <h2 className="text-lg font-medium text-varkaya-dark mb-4">SEO Defaults</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Meta Title</label>
            <input
              type="text"
              value={seo.title || ""}
              onChange={(e) => setSettings({ ...settings, seo: { ...seo, title: e.target.value } })}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Meta Description</label>
            <textarea
              value={seo.description || ""}
              onChange={(e) => setSettings({ ...settings, seo: { ...seo, description: e.target.value } })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary resize-none"
            />
          </div>
        </div>
        <button
          onClick={() => save("seo", seo)}
          className="mt-4 px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Save size={14} /> Save SEO
        </button>
      </section>
    </div>
  );
}
