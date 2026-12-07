"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { GripVertical, Eye, EyeOff, Settings } from "lucide-react";

interface Section {
  id: string;
  type: string;
  order: number;
  visible: boolean;
  config: Record<string, unknown>;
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

export default function HomepageBuilderPage() {
  const [sections, setSections] = useState<Section[]>([]);

  useEffect(() => {
    api<Section[]>("/api/content/sections/homepage").then(setSections);
  }, []);

  async function toggleVisibility(section: Section) {
    const updated = { ...section, visible: !section.visible };
    await api(`/api/admin/content/sections/${section.id}`, {
      method: "PUT",
      body: JSON.stringify({ visible: updated.visible }),
    });
    setSections((prev) => prev.map((s) => (s.id === section.id ? updated : s)));
  }

  async function moveSection(index: number, direction: "up" | "down") {
    const newSections = [...sections];
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= sections.length) return;

    [newSections[index], newSections[target]] = [newSections[target], newSections[index]];
    const reordered = newSections.map((s, i) => ({ ...s, order: i }));
    setSections(reordered);

    await api(`/api/admin/content/sections/homepage/reorder`, {
      method: "PUT",
      body: JSON.stringify({ order: reordered.map((s) => ({ id: s.id, order: s.order })) }),
    });
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Homepage Builder</h1>
        <p className="text-sm text-gray-500 mt-1">
          Drag to reorder sections. Toggle visibility to show or hide sections on the storefront.
        </p>
      </div>

      <div className="space-y-2">
        {sections.map((section, i) => (
          <div
            key={section.id}
            className={`bg-white rounded-lg border p-4 flex items-center gap-4 transition-opacity ${
              section.visible ? "border-gray-100" : "border-gray-100 opacity-50"
            }`}
          >
            <div className="flex flex-col gap-0.5">
              <button
                onClick={() => moveSection(i, "up")}
                disabled={i === 0}
                className="text-gray-300 hover:text-gray-600 disabled:opacity-30 text-xs"
              >
                ▲
              </button>
              <GripVertical size={14} className="text-gray-300" />
              <button
                onClick={() => moveSection(i, "down")}
                disabled={i === sections.length - 1}
                className="text-gray-300 hover:text-gray-600 disabled:opacity-30 text-xs"
              >
                ▼
              </button>
            </div>

            <div className="flex-1">
              <div className="text-sm font-medium text-varkaya-dark">
                {sectionLabels[section.type] || section.type}
              </div>
              <div className="text-xs text-gray-400">Order: {section.order}</div>
            </div>

            <button
              onClick={() => toggleVisibility(section)}
              className="p-2 rounded hover:bg-gray-50 transition-colors"
              title={section.visible ? "Hide section" : "Show section"}
            >
              {section.visible ? (
                <Eye size={16} className="text-varkaya-green" />
              ) : (
                <EyeOff size={16} className="text-gray-300" />
              )}
            </button>

            <a
              href={`/homepage/${section.type}`}
              className="p-2 rounded hover:bg-gray-50 transition-colors"
              title="Configure section"
            >
              <Settings size={16} className="text-gray-400" />
            </a>
          </div>
        ))}
      </div>

      {sections.length === 0 && (
        <div className="text-center py-12 text-gray-400 text-sm">
          No homepage sections found. Run the database seed to populate.
        </div>
      )}
    </div>
  );
}
