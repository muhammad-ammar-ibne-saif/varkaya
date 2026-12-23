"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/toast";
import { Button, Card, Input, Load, Page, Select, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { Loaded, useLoad } from "@/lib/use-load";

interface AiSettings { tryon_enabled?: boolean; tryon_quality?: string; style_match_enabled?: boolean; search_trending_tags?: string[] }
const MAX_TAGS = 12;

export default function AiSettingsPage() {
  const state = useLoad<AiSettings>("/api/admin/content/ai-settings");
  return <Page title="AI features" subtitle="Virtual try-on, style match and search suggestions."><Load state={state}>{(settings) => <Editor settings={settings} state={state} />}</Load></Page>;
}

function Editor({ settings, state }: { settings: AiSettings; state: Loaded<AiSettings> }) {
  const { busy, run } = useAction();
  const [tag, setTag] = useState("");
  const tags = settings.search_trending_tags ?? [];

  const save = <K extends keyof AiSettings>(key: K, value: AiSettings[K]) =>
    run(async () => {
      await api(`/api/admin/content/ai-settings/${key}`, { method: "PUT", body: { value } });
      state.setData((s) => ({ ...s, [key]: value }));
    }, "Saved");

  async function addTag(e: React.FormEvent) {
    e.preventDefault();
    const text = tag.trim();
    if (!text || tags.some((t) => t.toLowerCase() === text.toLowerCase())) return setTag("");
    if (await save("search_trending_tags", [...tags, text])) setTag("");
  }

  return (
    <div className="space-y-5">
      <Card title="Virtual try-on">
        <div className="space-y-4">
          <Toggle label="Customers can use virtual try-on" hint="Only for products that have it switched on. Each picture costs money at Replicate." checked={settings.tryon_enabled !== false} disabled={busy} onChange={(v) => save("tryon_enabled", v)} />
          <Select label="Picture quality" wrapperClass="max-w-xs" hint="Better pictures take longer and cost more." disabled={busy} value={settings.tryon_quality ?? "medium"} onChange={(e) => save("tryon_quality", e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></Select>
        </div>
      </Card>
      <Card title="Style match"><Toggle label="Suggest matching products on product pages" checked={settings.style_match_enabled !== false} disabled={busy} onChange={(v) => save("style_match_enabled", v)} /></Card>
      <Card title="Popular searches">
        <p className="text-sm text-gray-600 mb-3">These words take turns in the search bar of the shop, and customers can tap them before they type something. Without any, the shop uses the names of your collections.</p>
        {tags.length > 0 && <ul className="flex flex-wrap gap-2 mb-4">{tags.map((t) => <li key={t} className="inline-flex items-center gap-1 bg-gray-100 rounded-full pl-3 pr-1 py-1 text-sm">{t}<button type="button" disabled={busy} aria-label={`Remove ${t}`} onClick={() => save("search_trending_tags", tags.filter((x) => x !== t))} className="p-1 rounded-full hover:bg-gray-200"><X size={12} /></button></li>)}</ul>}
        <form onSubmit={addTag} className="flex items-end gap-2 max-w-sm"><Input label="Add a search" wrapperClass="flex-1" maxLength={40} value={tag} disabled={tags.length >= MAX_TAGS} onChange={(e) => setTag(e.target.value)} /><Button type="submit" variant="secondary" disabled={busy || !tag.trim() || tags.length >= MAX_TAGS}>Add</Button></form>
      </Card>
    </div>
  );
}
