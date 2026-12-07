"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Save, Cpu } from "lucide-react";

export default function AiSettingsPage() {
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Record<string, unknown>>("/api/content/ai-settings").then(setSettings);
  }, []);

  async function saveSetting(key: string, value: unknown) {
    setSaving(true);
    await api(`/api/admin/content/ai-settings/${key}`, {
      method: "PUT",
      body: JSON.stringify({ value }),
    });
    setSaving(false);
  }

  const tryonEnabled = settings.tryon_enabled as boolean ?? true;
  const tryonQuality = settings.tryon_quality as string ?? "high";
  const styleMatchEnabled = settings.style_match_enabled as boolean ?? true;
  const trendingTags = settings.search_trending_tags as string[] ?? [];

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">AI Features</h1>
        <p className="text-sm text-gray-500 mt-1">Configure Virtual Try-On, Style Match, and AI-powered search.</p>
      </div>

      {/* Virtual Try-On */}
      <section className="bg-white rounded-lg border border-gray-100 p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Cpu size={20} className="text-varkaya-primary" />
          <h2 className="text-lg font-medium text-varkaya-dark">Virtual Try-On</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-varkaya-dark">Enable Try-On</div>
              <div className="text-xs text-gray-400">Allow customers to virtually try on products</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={tryonEnabled}
                onChange={() => {
                  setSettings({ ...settings, tryon_enabled: !tryonEnabled });
                  saveSetting("tryon_enabled", !tryonEnabled);
                }}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-varkaya-primary"></div>
            </label>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Model Quality</label>
            <select
              value={tryonQuality}
              onChange={(e) => {
                setSettings({ ...settings, tryon_quality: e.target.value });
                saveSetting("tryon_quality", e.target.value);
              }}
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
            >
              <option value="low">Low (faster, less accurate)</option>
              <option value="medium">Medium (balanced)</option>
              <option value="high">High (best quality)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Style Match */}
      <section className="bg-white rounded-lg border border-gray-100 p-6 mb-6">
        <h2 className="text-lg font-medium text-varkaya-dark mb-4">Style Match</h2>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-varkaya-dark">Enable Style Match</div>
            <div className="text-xs text-gray-400">AI-powered outfit recommendations based on preferences</div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={styleMatchEnabled}
              onChange={() => {
                setSettings({ ...settings, style_match_enabled: !styleMatchEnabled });
                saveSetting("style_match_enabled", !styleMatchEnabled);
              }}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-varkaya-primary"></div>
          </label>
        </div>
      </section>

      {/* Search Config */}
      <section className="bg-white rounded-lg border border-gray-100 p-6">
        <h2 className="text-lg font-medium text-varkaya-dark mb-4">Search Configuration</h2>
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">Trending Tags</label>
          <div className="flex flex-wrap gap-2 mb-3">
            {trendingTags.map((tag, i) => (
              <span key={i} className="px-2 py-1 bg-varkaya-primary/10 text-varkaya-primary text-xs rounded">
                {tag}
                <button
                  onClick={() => {
                    const newTags = trendingTags.filter((_, j) => j !== i);
                    setSettings({ ...settings, search_trending_tags: newTags });
                    saveSetting("search_trending_tags", newTags);
                  }}
                  className="ml-1.5 text-varkaya-primary/60 hover:text-varkaya-primary"
                >
                  x
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add trending tag..."
              className="flex-1 px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const input = e.currentTarget;
                  const newTags = [...trendingTags, input.value.trim()];
                  setSettings({ ...settings, search_trending_tags: newTags });
                  saveSetting("search_trending_tags", newTags);
                  input.value = "";
                }
              }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
