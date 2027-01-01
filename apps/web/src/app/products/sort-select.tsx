"use client";

import { useRouter } from "next/navigation";

export function SortSelect({ value, options }: { value: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter();
  return (
    <select aria-label="Sort products" value={value} onChange={(e) => router.push(options.find((o) => o.value === e.target.value)!.href)} className="min-h-12 px-3 border border-varkaya-dark/50 bg-white">
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
