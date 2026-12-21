"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Save, ArrowLeft } from "lucide-react";

interface Section {
  id: string;
  type: string;
  pageSlug: string;
  order: number;
  visible: boolean;
  config: string;
}

const sectionLabels: Record<string, string> = {
  announcement_bar: "Announcement Bar",
  hero_carousel: "Hero Carousel",
  brand_features: "Brand Features",
  ai_tryon_banner: "AI Try-On Banner",
  trending_products: "Trending Products",
  collections_grid: "Collections Grid",
  ai_features: "AI Features Showcase",
  designer_spotlight: "Student Designer Spotlight",
  newsletter: "Newsletter Signup",
};

const configFields: Record<string, { key: string; label: string; type: "text" | "textarea" | "number" | "boolean" | "color" }[]> = {
  announcement_bar: [
    { key: "text", label: "Announcement Text", type: "text" },
    { key: "link", label: "Link URL", type: "text" },
    { key: "backgroundColor", label: "Background Color", type: "color" },
    { key: "textColor", label: "Text Color", type: "color" },
  ],
  hero_carousel: [
    { key: "autoplay", label: "Autoplay", type: "boolean" },
    { key: "interval", label: "Slide Interval (ms)", type: "number" },
    { key: "showDots", label: "Show Navigation Dots", type: "boolean" },
  ],
  brand_features: [
    { key: "title", label: "Section Title", type: "text" },
    { key: "subtitle", label: "Subtitle", type: "text" },
  ],
  ai_tryon_banner: [
    { key: "heading", label: "Heading", type: "text" },
    { key: "description", label: "Description", type: "textarea" },
    { key: "ctaText", label: "CTA Button Text", type: "text" },
    { key: "ctaLink", label: "CTA Link", type: "text" },
  ],
  trending_products: [
    { key: "title", label: "Section Title", type: "text" },
    { key: "count", label: "Number of Products", type: "number" },
  ],
  collections_grid: [
    { key: "title", label: "Section Title", type: "text" },
    { key: "maxDisplay", label: "Max Collections to Show", type: "number" },
    { key: "showFeaturedOnly", label: "Featured Only", type: "boolean" },
  ],
  ai_features: [
    { key: "heading", label: "Heading", type: "text" },
    { key: "description", label: "Description", type: "textarea" },
  ],
  designer_spotlight: [
    { key: "title", label: "Section Title", type: "text" },
    { key: "subtitle", label: "Subtitle", type: "text" },
    { key: "maxDisplay", label: "Max Designers to Show", type: "number" },
  ],
  newsletter: [
    { key: "heading", label: "Heading", type: "text" },
    { key: "description", label: "Description", type: "text" },
    { key: "buttonText", label: "Button Text", type: "text" },
    { key: "placeholder", label: "Input Placeholder", type: "text" },
  ],
};

export default function SectionConfigPage() {
  const params = useParams();
  const router = useRouter();
  const sectionType = params.type as string;

  const [section, setSection] = useState<Section | null>(null);
  const [config, setConfig] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Section[]>("/api/content/sections/homepage").then((sections) => {
      const found = sections.find((s) => s.type === sectionType);
      if (found) {
        setSection(found);
        try {
          setConfig(JSON.parse(found.config || "{}"));
        } catch {
          setConfig({});
        }
      }
    });
  }, [sectionType]);

  async function handleSave() {
    if (!section) return;
    setSaving(true);
    await api(`/api/admin/content/sections/${section.id}`, {
      method: "PUT",
      body: JSON.stringify({ config: JSON.stringify(config) }),
    });
    setSaving(false);
  }

  const fields = configFields[sectionType] || [];
  const label = sectionLabels[sectionType] || sectionType;

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => router.push("/homepage")} className="p-2 rounded hover:bg-gray-100">
          <ArrowLeft size={18} className="text-gray-400" />
        </button>
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">{label}</h1>
          <p className="text-sm text-gray-500 mt-1">Configure this homepage section&apos;s content and display settings.</p>
        </div>
      </div>

      {!section ? (
        <div className="text-center py-12 text-gray-400 text-sm">
          Section not found. Make sure the database is seeded.
        </div>
      ) : fields.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <p className="text-sm text-gray-500">
            This section uses default settings and pulls content automatically. No configuration needed.
          </p>
          <div className="mt-4">
            <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Raw Config (JSON)</label>
            <textarea
              value={JSON.stringify(config, null, 2)}
              onChange={(e) => {
                try { setConfig(JSON.parse(e.target.value)); } catch {}
              }}
              rows={8}
              className="w-full px-3 py-2 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-varkaya-primary resize-none"
            />
            <button
              onClick={handleSave}
              disabled={saving}
              className="mt-3 px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              <Save size={14} /> {saving ? "Saving..." : "Save Config"}
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-100 p-6 space-y-4">
          {fields.map((field) => (
            <div key={field.key}>
              <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">
                {field.label}
              </label>
              {field.type === "boolean" ? (
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!config[field.key]}
                    onChange={(e) => setConfig({ ...config, [field.key]: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-varkaya-primary"></div>
                </label>
              ) : field.type === "textarea" ? (
                <textarea
                  value={(config[field.key] as string) || ""}
                  onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary resize-none"
                />
              ) : field.type === "number" ? (
                <input
                  type="number"
                  value={(config[field.key] as number) || ""}
                  onChange={(e) => setConfig({ ...config, [field.key]: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                />
              ) : field.type === "color" ? (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={(config[field.key] as string) || "#000000"}
                    onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                    className="w-8 h-8 rounded border border-gray-200 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={(config[field.key] as string) || ""}
                    onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                    placeholder="#7B2332"
                    className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-varkaya-primary"
                  />
                </div>
              ) : (
                <input
                  type="text"
                  value={(config[field.key] as string) || ""}
                  onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                />
              )}
            </div>
          ))}
          <button
            onClick={handleSave}
            disabled={saving}
            className="mt-2 px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
          >
            <Save size={14} /> {saving ? "Saving..." : "Save Configuration"}
          </button>
        </div>
      )}
    </div>
  );
}
