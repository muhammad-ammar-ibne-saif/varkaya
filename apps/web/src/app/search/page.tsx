import type { Metadata } from "next";
import Link from "next/link";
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
    ...understood.colors.map((c) => `Colour: ${c}`),
    understood.size && `Size ${understood.size}`,
    understood.min && `Over ${formatPrice(understood.min)}`,
    understood.max && `Up to ${formatPrice(understood.max)}`,
  ].filter((c): c is string => !!c);

  return (
    <>
      <section data-under-header="light" className="bg-block-sky text-varkaya-dark">
        <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-[calc(var(--header-h)+1.5rem)] lg:pt-[calc(var(--header-h)+3rem)] pb-8 lg:pb-14">
          <SearchForm key={query} initialQuery={query} />
          <div className="flex flex-wrap gap-2 mt-4 min-h-11">
            {chips.map((c) => <span key={c} className="inline-flex items-center min-h-10 px-3.5 bg-varkaya-dark text-white">{c}</span>)}
            {!query && searchTags.map((tag) => <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`} className="inline-flex items-center min-h-11 px-4 border border-varkaya-dark hover:bg-varkaya-dark hover:text-white">{tag}</Link>)}
          </div>
        </div>
      </section>
      {query && (
        <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-7 lg:py-11 lg:pb-24">
          {products.length > 0 ? (
            <><p className="text-lg mb-5">{products.length === 1 ? "1 piece" : `${products.length} pieces`}</p><ProductGrid products={products.slice((page - 1) * PER_PAGE, page * PER_PAGE)} /></>
          ) : (
            <div className="py-6"><h2 className="display">Nothing matches that yet</h2><p className="mt-4 text-[19px]">Try one word, like “shirt”, or a colour. You can also <Link href="/products" className="underline underline-offset-4">see everything</Link>.</p></div>
          )}
          <Pagination page={page} pages={Math.ceil(products.length / PER_PAGE)} href={(p) => `/search?${new URLSearchParams({ q: query, page: String(p) })}`} />
        </div>
      )}
    </>
  );
}
