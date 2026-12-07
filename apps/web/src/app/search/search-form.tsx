"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchForm({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-lg mx-auto">
      <div className="relative flex-1">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="absolute left-4 top-1/2 -translate-y-1/2 text-varkaya-text-light"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M16 16l5 5" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for kurtas, lawn suits, designers..."
          className="w-full pl-12 pr-4 py-3.5 border border-varkaya-primary/10 text-sm focus:outline-none focus:border-varkaya-primary transition-colors"
          autoFocus
        />
      </div>
      <button
        type="submit"
        className="px-8 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 transition-opacity"
      >
        Search
      </button>
    </form>
  );
}
