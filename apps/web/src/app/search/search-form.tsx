"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchForm({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();

  return (
    <form
      role="search"
      className="flex gap-2 max-w-lg mx-auto"
      onSubmit={(e) => {
        e.preventDefault();
        if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      }}
    >
      <input type="search" aria-label="Search products" maxLength={200} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “black trousers under 7000”" className="field flex-1 min-w-0" autoFocus={!initialQuery} />
      <button type="submit" className="btn-primary px-6">Search</button>
    </form>
  );
}
