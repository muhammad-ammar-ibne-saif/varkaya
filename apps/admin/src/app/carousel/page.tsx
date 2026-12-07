"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Trash2, Eye, EyeOff, Save } from "lucide-react";

interface Slide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  order: number;
  active: boolean;
}

export default function CarouselPage() {
  const [slides, setSlides] = useState<Slide[]>([]);

  useEffect(() => {
    api<Slide[]>("/api/content/carousel").then(setSlides);
  }, []);

  async function toggleActive(slide: Slide) {
    const updated = { ...slide, active: !slide.active };
    await api(`/api/admin/content/carousel/${slide.id}`, {
      method: "PUT",
      body: JSON.stringify({ active: updated.active }),
    });
    setSlides((prev) => prev.map((s) => (s.id === slide.id ? updated : s)));
  }

  async function updateSlide(id: string, data: Partial<Slide>) {
    await api(`/api/admin/content/carousel/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
  }

  async function deleteSlide(id: string) {
    await api(`/api/admin/content/carousel/${id}`, { method: "DELETE" });
    setSlides((prev) => prev.filter((s) => s.id !== id));
  }

  async function addSlide() {
    const slide = await api<Slide>("/api/admin/content/carousel", {
      method: "POST",
      body: JSON.stringify({
        title: "New Slide",
        subtitle: "",
        imageUrl: "/images/hero-placeholder.jpg",
        ctaText: "Shop Now",
        ctaLink: "/products",
        order: slides.length,
        active: false,
      }),
    });
    setSlides([...slides, slide]);
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Hero Carousel</h1>
          <p className="text-sm text-gray-500 mt-1">Manage the hero slides on the homepage.</p>
        </div>
        <button
          onClick={addSlide}
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={14} /> Add Slide
        </button>
      </div>

      <div className="space-y-4">
        {slides.map((slide) => (
          <div key={slide.id} className="bg-white rounded-lg border border-gray-100 p-5">
            <div className="flex items-start gap-4">
              <div
                className="w-40 h-24 rounded bg-gray-100 flex-shrink-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${slide.imageUrl})` }}
              />
              <div className="flex-1 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Title</label>
                    <input
                      type="text"
                      value={slide.title}
                      onChange={(e) => setSlides((prev) => prev.map((s) => (s.id === slide.id ? { ...s, title: e.target.value } : s)))}
                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={slide.subtitle || ""}
                      onChange={(e) => setSlides((prev) => prev.map((s) => (s.id === slide.id ? { ...s, subtitle: e.target.value } : s)))}
                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">CTA Text</label>
                    <input
                      type="text"
                      value={slide.ctaText || ""}
                      onChange={(e) => setSlides((prev) => prev.map((s) => (s.id === slide.id ? { ...s, ctaText: e.target.value } : s)))}
                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">CTA Link</label>
                    <input
                      type="text"
                      value={slide.ctaLink || ""}
                      onChange={(e) => setSlides((prev) => prev.map((s) => (s.id === slide.id ? { ...s, ctaLink: e.target.value } : s)))}
                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => updateSlide(slide.id, { title: slide.title, subtitle: slide.subtitle, ctaText: slide.ctaText, ctaLink: slide.ctaLink })}
                  className="p-1.5 rounded hover:bg-gray-50"
                  title="Save changes"
                >
                  <Save size={14} className="text-varkaya-green" />
                </button>
                <button onClick={() => toggleActive(slide)} className="p-1.5 rounded hover:bg-gray-50">
                  {slide.active ? <Eye size={14} className="text-varkaya-green" /> : <EyeOff size={14} className="text-gray-300" />}
                </button>
                <button onClick={() => deleteSlide(slide.id)} className="p-1.5 rounded hover:bg-red-50">
                  <Trash2 size={14} className="text-red-400" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
