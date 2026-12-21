"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface SearchProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  images: { url: string }[];
  designer: { name: string } | null;
}

export function SearchDropdown() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setResults([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/products?search=${encodeURIComponent(q)}&limit=6`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.products || []);
      }
    } catch { setResults([]); }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, search]);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("mousedown", handleClick); document.removeEventListener("keydown", handleKey); };
  }, []);

  const imgSrc = (p: SearchProduct) => {
    const url = p.images?.[0]?.url;
    if (!url) return "/placeholder.jpg";
    if (url.startsWith("http")) return url;
    return `${API_URL}${url}`;
  };

  return (
    <div ref={containerRef} className="relative">
      <button onClick={() => setOpen(!open)} className="text-varkaya-dark hover:opacity-70">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/></svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-3 w-[340px] sm:w-[420px] bg-white shadow-2xl border border-black/5 rounded-lg z-[60] overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 border-b border-black/5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="1.5"><circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/></svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, designers..."
              className="flex-1 text-sm outline-none bg-transparent placeholder:text-gray-400"
            />
            {query && (
              <button onClick={() => { setQuery(""); setResults([]); }} className="text-gray-400 hover:text-gray-600">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            )}
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {loading && (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 border-2 border-varkaya-primary/30 border-t-varkaya-primary rounded-full animate-spin" />
              </div>
            )}

            {!loading && query.length >= 2 && results.length === 0 && (
              <div className="py-8 text-center text-sm text-gray-400">No products found for &ldquo;{query}&rdquo;</div>
            )}

            {!loading && results.length > 0 && (
              <>
                {results.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="w-12 h-12 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                      <img src={imgSrc(p)} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{p.name}</div>
                      {p.designer && <div className="text-[11px] text-gray-400">by {p.designer.name}</div>}
                    </div>
                    <div className="text-sm font-semibold text-varkaya-primary flex-shrink-0">
                      Rs. {p.price.toLocaleString()}
                    </div>
                  </Link>
                ))}
                <Link
                  href={`/search?q=${encodeURIComponent(query)}`}
                  onClick={() => setOpen(false)}
                  className="block text-center py-3 text-xs text-varkaya-primary font-medium border-t border-black/5 hover:bg-gray-50"
                >
                  View all results &rarr;
                </Link>
              </>
            )}

            {!loading && query.length < 2 && (
              <div className="p-4">
                <div className="text-[10px] tracking-wider uppercase text-gray-400 mb-3">Popular Searches</div>
                <div className="flex flex-wrap gap-2">
                  {["Pant Suits", "Blazers", "Office Wear", "Formal Kurta", "Accessories"].map((term) => (
                    <button
                      key={term}
                      onClick={() => setQuery(term)}
                      className="px-3 py-1.5 text-xs bg-gray-50 hover:bg-gray-100 rounded-full transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
