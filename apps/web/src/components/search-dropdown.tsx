"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { request } from "@/lib/client-api";
import { formatPrice, imageUrl } from "@/lib/format";
import type { ProductPage, ProductSummary } from "@/lib/types";

type Status = "idle" | "loading" | "done" | "error";

export function SearchDropdown({ tags }: { tags: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductSummary[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const input = useRef<HTMLInputElement>(null);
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
      request<ProductPage>(`/api/ai/search?${new URLSearchParams({ q: term, limit: "6" })}`)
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
    input.current?.focus();
    const onClick = (e: MouseEvent) => { if (!container.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!term) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <div ref={container} className="sm:relative">
      <button onClick={() => setOpen(!open)} aria-label="Search" aria-expanded={open} className="p-2 text-varkaya-dark hover:opacity-70"><Search size={19} strokeWidth={1.5} /></button>

      {open && (
        <div className="absolute inset-x-3 sm:inset-x-auto sm:right-0 top-full mt-2 sm:w-[420px] bg-white shadow-2xl border border-black/5 rounded-lg z-[60] overflow-hidden">
          <form onSubmit={submit} className="flex items-center gap-3 px-4 py-3 border-b border-black/5">
            <Search size={16} strokeWidth={1.5} className="text-gray-500" />
            <input ref={input} type="search" enterKeyHint="search" aria-label="Search products" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “maroon kurta under 9000”" className="flex-1 min-w-0 text-base sm:text-sm outline-none bg-transparent placeholder:text-gray-500 [&::-webkit-search-cancel-button]:hidden" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="p-1 text-gray-500 hover:text-gray-700"><X size={16} /></button>}
          </form>

          <div className="max-h-[60vh] overflow-y-auto" aria-live="polite">
            {status === "loading" && <div className="py-8 text-center text-sm text-varkaya-text-light">Searching…</div>}
            {status === "error" && <div className="py-8 text-center text-sm text-varkaya-text-light">Search is not available right now. Please try again.</div>}
            {status === "done" && results.length === 0 && <div className="py-8 px-4 text-center text-sm text-varkaya-text-light">No products found for &ldquo;{term}&rdquo;</div>}
            {status === "done" && results.length > 0 && (
              <>
                {results.map((p) => (
                  <Link key={p.id} href={`/products/${p.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors">
                    <div className="w-12 h-14 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                      {p.images[0] && <img src={imageUrl(p.images[0].url, 150)} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{p.name}</div>
                      {p.designer && <div className="text-xs text-varkaya-text-light">by {p.designer.name}</div>}
                    </div>
                    <div className="text-sm font-semibold text-varkaya-primary flex-shrink-0">{formatPrice(p.price)}</div>
                  </Link>
                ))}
                <Link href={`/search?q=${encodeURIComponent(term)}`} onClick={() => setOpen(false)} className="block text-center py-3 text-sm text-varkaya-primary font-medium border-t border-black/5 hover:bg-gray-50">View all results</Link>
              </>
            )}
            {status === "idle" && tags.length > 0 && (
              <div className="p-4">
                <div className="text-xs text-varkaya-text-light mb-3">Popular searches</div>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => <button key={tag} onClick={() => setQuery(tag)} className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-full transition-colors capitalize">{tag}</button>)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
