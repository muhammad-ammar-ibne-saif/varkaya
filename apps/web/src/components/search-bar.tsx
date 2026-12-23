"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatPrice, imageUrl } from "@/lib/format";
import type { ProductSummary } from "@/lib/types";
import { SearchHint } from "./search-hint";

type Status = "idle" | "loading" | "done" | "error";

/** From tablets upwards the field is always in the header. On phones a button opens it. */
export function SearchBar({ tags }: { tags: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductSummary[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const phoneInput = useRef<HTMLInputElement>(null);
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
    // Hidden on larger screens, where this does nothing.
    phoneInput.current?.focus();
    const onClick = (e: MouseEvent) => { if (!container.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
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

  const field = (className: string, ref?: React.Ref<HTMLInputElement>) => (
    <form role="search" onSubmit={submit} className={`items-center gap-2.5 ${className}`}>
      <Search size={17} strokeWidth={1.5} className="flex-shrink-0 text-varkaya-dark" />
      <div className="relative h-full min-w-0 flex-1">
        {!query && <SearchHint words={tags} />}
        <input
          ref={ref}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Search products"
          maxLength={200}
          value={query}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          className="relative h-full w-full bg-transparent text-base outline-none focus-visible:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
      </div>
      {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="flex-shrink-0 p-1 text-gray-500 hover:text-gray-700"><X size={16} /></button>}
    </form>
  );

  return (
    <div ref={container} onBlur={(e) => { if (e.relatedTarget && !container.current?.contains(e.relatedTarget)) setOpen(false); }} className="md:relative">
      <button onClick={() => setOpen(!open)} aria-label="Search" aria-expanded={open} className="p-2 text-varkaya-dark hover:opacity-70 md:hidden"><Search size={19} strokeWidth={1.5} /></button>
      {field("hidden md:flex h-10 w-56 xl:w-64 rounded-full border border-transparent bg-black/5 pl-4 pr-3 transition-colors focus-within:border-varkaya-primary/40 focus-within:bg-white")}

      {open && (
        <div className="absolute inset-x-3 md:inset-x-auto md:right-0 top-full mt-2 md:w-[420px] bg-white shadow-xl border border-black/10 z-[60] overflow-hidden">
          {field("flex md:hidden h-12 border-b border-black/5 px-4", phoneInput)}

          <div className="max-h-[60vh] overflow-y-auto" aria-live="polite">
            {status === "loading" && <div className="py-8 text-center text-sm text-varkaya-text-light">Searching…</div>}
            {status === "error" && <div className="py-8 text-center text-sm text-varkaya-text-light">Search is not available right now. Please try again.</div>}
            {status === "done" && results.length === 0 && <div className="py-8 px-4 text-center text-sm text-varkaya-text-light">No products found for &ldquo;{term}&rdquo;</div>}
            {status === "done" && results.length > 0 && (
              <>
                {results.map((p) => (
                  <Link key={p.id} href={`/products/${p.slug}`} onClick={leave} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors">
                    <div className="w-12 h-14 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                      {p.images[0] && <img src={imageUrl(p.images[0].url, 150)} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{p.name}</div>
                      {p.category && <div className="text-xs text-varkaya-text-light">{p.category.name}</div>}
                    </div>
                    <div className="text-sm font-semibold text-varkaya-primary flex-shrink-0">{formatPrice(p.price)}</div>
                  </Link>
                ))}
                <Link href={`/search?q=${encodeURIComponent(term)}`} onClick={leave} className="block text-center py-3 text-sm text-varkaya-primary font-medium border-t border-black/5 hover:bg-gray-50">View all results</Link>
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
