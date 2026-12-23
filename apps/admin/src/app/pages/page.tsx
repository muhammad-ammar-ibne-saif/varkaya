"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { useAction } from "@/components/toast";
import { Button, buttonClass, Card, Input, Load, Page, Tabs, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDateTime, storeUrl } from "@/lib/format";
import { Loaded, useLoad } from "@/lib/use-load";

interface PageText { slug: string; title: string; content: string; lastUpdated: string | null }

const PAGES = [{ value: "about", label: "Our story" }, { value: "custom-tailoring", label: "Custom tailoring" }, { value: "shipping", label: "Shipping" }, { value: "refund", label: "Returns" }, { value: "custom-order-policy", label: "Custom orders" }, { value: "privacy", label: "Privacy" }, { value: "terms", label: "Terms" }];
const UNSAVED = "You have changes that are not saved. Leave them behind?";

export default function PagesPage() {
  const [slug, setSlug] = useState("about");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <Page title="Pages" subtitle="The text of the information pages in the shop.">
      <Tabs value={slug} options={PAGES} onChange={(next) => { if (next !== slug && (!dirty || confirm(UNSAVED))) { setSlug(next); setDirty(false); } }} />
      <PageLoader key={slug} slug={slug} onDirty={setDirty} />
    </Page>
  );
}

function PageLoader({ slug, onDirty }: { slug: string; onDirty: (dirty: boolean) => void }) {
  const state = useLoad<PageText>(`/api/admin/content/pages/${slug}`);
  return <Load state={state}>{(page) => <Editor page={page} state={state} onDirty={onDirty} />}</Load>;
}

function Editor({ page, state, onDirty }: { page: PageText; state: Loaded<PageText>; onDirty: (dirty: boolean) => void }) {
  const { busy, run } = useAction();
  const [title, setTitle] = useState(page.title);
  const [content, setContent] = useState(page.content);
  const changed = title !== page.title || content !== page.content;
  useEffect(() => onDirty(changed), [changed, onDirty]);

  async function save() {
    await run(async () => state.setData(await api<PageText>(`/api/admin/content/pages/${page.slug}`, { method: "PUT", body: { title: title.trim(), content } })), "Page saved");
  }

  return (
    <Card>
      <div className="space-y-4">
        <Input label="Title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea label="Text" rows={22} maxLength={100_000} className="font-mono leading-relaxed" value={content} onChange={(e) => setContent(e.target.value)} />
        <div className="text-xs text-gray-600 bg-gray-50 rounded p-3 space-y-1">
          <p>Leave an empty line between paragraphs.</p>
          <p><code>## Heading</code> makes a heading, <code>- item</code> a list and <code>1. item</code> a numbered list.</p>
          <p><code>**bold**</code> makes text bold, and <code>[contact page](/contact)</code> makes a link.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={busy || !changed || !title.trim() || !content.trim()} onClick={save}>{busy ? "Saving…" : "Save page"}</Button>
          <a href={storeUrl(`/${page.slug}`)} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}><ExternalLink size={14} />See the page</a>
          <span className="text-xs text-gray-600">{page.lastUpdated ? `Last changed ${formatDateTime(page.lastUpdated)}` : "This is the standard text. Please read it and adapt it to your shop."}</span>
        </div>
      </div>
    </Card>
  );
}
