import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { allProducts, getCategories } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { searchProducts } from "@/lib/search";
import { getAiSettings } from "@/lib/site";
import { SearchForm } from "./search-form";

export const metadata: Metadata = { title: "Search", robots: { index: false } };
const PER_PAGE = 12;

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string }> }) {
  const params = await searchParams;
  const query = String([params.q].flat()[0] ?? "").trim().slice(0, 200);
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const [all, categories, { searchTags }] = await Promise.all([query ? allProducts({ sort: "trending" }) : [], getCategories(), getAiSettings()]);
  const { products, understood } = searchProducts(query, all, categories);
  const chips = [
    ...understood.colors,
    understood.size && `Size ${understood.size}`,
    understood.min && `Over ${formatPrice(understood.min)}`,
    understood.max && `Under ${formatPrice(understood.max)}`,
  ].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <PageHeader title="Search" />
      <SearchForm key={query} initialQuery={query} />
      {query ? (
        <div className="mt-10">
          <p className="text-sm text-varkaya-text-light text-center mb-3">{products.length} {products.length === 1 ? "result" : "results"} for &ldquo;{query}&rdquo;</p>
          {chips.length > 0 && <div className="flex justify-center flex-wrap gap-2 mb-8">{chips.map((c) => <span key={String(c)} className="px-3 py-1 bg-varkaya-dark/5 text-xs capitalize">{c}</span>)}</div>}
          {products.length > 0 ? <ProductGrid products={products.slice((page - 1) * PER_PAGE, page * PER_PAGE)} /> : <p className="text-center py-12 text-sm">We have nothing like this in stock. Try other words, or <Link href="/products" className="underline">see everything</Link>.</p>}
          <Pagination page={page} pages={Math.ceil(products.length / PER_PAGE)} href={(p) => `/search?${new URLSearchParams({ q: query, page: String(p) })}`} />
        </div>
      ) : searchTags.length > 0 && (
        <div className="flex justify-center gap-3 mt-8 flex-wrap">
          {searchTags.map((tag) => <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`} className="px-4 py-2 border border-varkaya-dark/20 text-sm capitalize hover:border-varkaya-dark">{tag}</Link>)}
        </div>
      )}
    </div>
  );
}
