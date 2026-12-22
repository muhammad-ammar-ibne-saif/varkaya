import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { searchProducts } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { getAiSettings } from "@/lib/site";
import type { ProductPage } from "@/lib/types";
import { SearchForm } from "./search-form";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

type Result = ProductPage & { parsed?: { colors: string[]; maxPrice?: number; minPrice?: number } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string }> }) {
  const params = await searchParams;
  const query = String([params.q].flat()[0] ?? "").trim().slice(0, 200);
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const [result, { searchTags }] = await Promise.all([query ? searchProducts<Result>(query, page) : null, getAiSettings()]);
  const understood = [
    ...(result?.parsed?.colors ?? []),
    result?.parsed?.minPrice && `Over ${formatPrice(result.parsed.minPrice)}`,
    result?.parsed?.maxPrice && `Under ${formatPrice(result.parsed.maxPrice)}`,
  ].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <PageHeader title="Search" />
      <SearchForm key={query} initialQuery={query} />
      {result ? (
        <div className="mt-8">
          <p className="text-sm text-varkaya-text-light text-center mb-3">{result.total} {result.total === 1 ? "result" : "results"} for &ldquo;{query}&rdquo;</p>
          {understood.length > 0 && <div className="flex justify-center flex-wrap gap-2 mb-6">{understood.map((u) => <span key={String(u)} className="px-3 py-1 bg-varkaya-primary/10 text-varkaya-primary text-xs rounded-full capitalize">{u}</span>)}</div>}
          {result.products.length > 0 ? <ProductGrid products={result.products} /> : <p className="text-center py-12 text-sm">Try other words, or <Link href="/products" className="text-varkaya-primary underline">browse all products</Link>.</p>}
          <Pagination page={page} pages={result.pages} href={(p) => `/search?${new URLSearchParams({ q: query, page: String(p) })}`} />
        </div>
      ) : searchTags.length > 0 && (
        <div className="flex justify-center gap-3 mt-8 flex-wrap">
          {searchTags.map((tag) => <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`} className="px-4 py-2 border border-varkaya-primary/20 text-sm capitalize hover:border-varkaya-primary hover:text-varkaya-primary">{tag}</Link>)}
        </div>
      )}
    </div>
  );
}
