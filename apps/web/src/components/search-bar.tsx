"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import type { ProductSummary } from "@/lib/types";
import { ProductThumb } from "./product-picture";
import { SearchHint } from "./search-hint";

type Status = "idle" | "loading" | "done" | "error";
const SHOWN = 4;

/** The search field of the header, with changing suggestions. It understands a colour, a piece and a price in one sentence. */
export function SearchBar({ tags }: { tags: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductSummary[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const container = useRef<HTMLDivElement>(null);
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) {
      setStatus("idle");
      return;
    }
    setStatus("loading");
    let stale = false;
    const timer = setTimeout(() => {
      fetch(`/api/search?${new URLSearchParams({ q: term })}`)
        .then((res) => (res.ok ? (res.json() as Promise<{ products: ProductSummary[] }>) : Promise.reject(new Error("Search failed"))))
        .then((data) => {
          if (stale) return;
          setResults(data.products);
          setStatus("done");
        })
        .catch(() => { if (!stale) setStatus("error"); });
    }, 300);
    return () => { stale = true; clearTimeout(timer); };
  }, [term]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (!container.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") leave(); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  /** After a choice the field is empty again, so the suggestions continue. */
  function leave() {
    setOpen(false);
    setQuery("");
    if (container.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!term) return;
    leave();
    router.push(`/search?q=${encodeURIComponent(term)}`);
  }

  const note = (text: string) => <p className="p-5 text-varkaya-text-light">{text}</p>;

  return (
    <div ref={container} onBlur={(e) => { if (e.relatedTarget && !container.current?.contains(e.relatedTarget)) setOpen(false); }} className="lg:relative">
      <form role="search" onSubmit={submit} className="search-field flex items-center gap-2.5 h-11 pl-3 pr-1 border border-[color-mix(in_srgb,currentColor_60%,transparent)] transition-colors">
        <Search size={20} strokeWidth={1.5} className="flex-shrink-0" />
        <div className="relative h-full min-w-0 flex-1">
          {!query && <SearchHint words={tags} />}
          <input
            type="search" enterKeyHint="search" autoComplete="off" aria-label="Search the shop" maxLength={200} value={query}
            onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            className="relative h-full w-full bg-transparent text-base outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear the search" className="flex-shrink-0 w-10 h-10 flex items-center justify-center"><X size={19} strokeWidth={1.5} /></button>}
      </form>

      {open && (status !== "idle" || tags.length > 0) && (
        <div className="absolute inset-x-3 lg:inset-x-auto lg:right-0 top-full mt-2 lg:w-[440px] bg-varkaya-cream text-varkaya-dark shadow-2xl z-[60] max-h-[70vh] overflow-y-auto" aria-live="polite">
          {status === "loading" && note("Searching…")}
          {status === "error" && note("Search is not available right now. Please try again.")}
          {status === "done" && results.length === 0 && note(`Nothing matches “${term}”. Try a colour or a piece.`)}
          {status === "done" && results.length > 0 && (
            <div className="p-[18px]">
              <p className="text-varkaya-text-light mb-3">{results.length === 1 ? "1 piece" : `${results.length} pieces`}</p>
              {results.slice(0, SHOWN).map((p) => (
                <Link key={p.id} href={`/products/${p.slug}`} onClick={leave} className="grid grid-cols-[52px_1fr_auto] items-center gap-3.5 py-2 border-t border-varkaya-dark/15 hover:bg-black/5">
                  <ProductThumb product={p} className="h-[66px]" />
                  <span className="min-w-0">{p.name}</span>
                  <span className="font-medium whitespace-nowrap">{formatPrice(p.price)}</span>
                </Link>
              ))}
              <Link href={`/search?q=${encodeURIComponent(term)}`} onClick={leave} className="mt-3 flex items-center justify-center min-h-12 bg-varkaya-dark text-white font-medium hover:opacity-85">See all results</Link>
            </div>
          )}
          {status === "idle" && (
            <div className="p-[18px]">
              <p className="text-varkaya-text-light mb-3">Popular searches</p>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => <button key={tag} onClick={() => setQuery(tag)} className="min-h-11 px-3.5 border border-varkaya-dark/30 hover:border-varkaya-dark">{tag}</button>)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
