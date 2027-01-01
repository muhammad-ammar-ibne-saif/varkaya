"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchForm({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();

  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`); }}>
      <h1 className="text-lg mb-2"><label htmlFor="search">Search by colour, piece or price</label></h1>
      <div className="flex items-end gap-3 border-b-[3px] border-varkaya-dark pb-2.5">
        <input id="search" type="search" maxLength={200} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Black trousers under 7000" autoFocus={!initialQuery} className="flex-1 min-w-0 bg-transparent outline-none focus-visible:outline-none placeholder:text-varkaya-dark/45 font-medium tracking-[-0.05em] leading-[1.1] text-[34px] sm:text-6xl lg:text-[min(6.4vw,92px)] [&::-webkit-search-cancel-button]:hidden" />
        <button type="submit" aria-label="Search" className="w-14 h-14 lg:w-16 lg:h-16 flex items-center justify-center flex-shrink-0 bg-varkaya-dark text-white hover:opacity-85"><ArrowRight size={26} strokeWidth={1.5} /></button>
      </div>
    </form>
  );
}
