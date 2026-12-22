import { Search, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { fetchContent, fetchProducts, orElse } from "@/lib/api";
import type { Category, Collection, ProductPage } from "@/lib/types";
import { SortSelect } from "./sort-select";

const KEYS = ["category", "collection", "search", "sale", "tryon", "featured", "sort"] as const;
type Filters = Partial<Record<(typeof KEYS)[number], string>>;
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Best selling" },
  { value: "trending", label: "Trending" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

async function load(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  const filters: Filters = {};
  for (const key of KEYS) {
    const value = params[key];
    if (typeof value === "string" && value.trim()) filters[key] = value.trim();
  }
  const [categories, collections] = await Promise.all([
    orElse(fetchContent<Category[]>("/categories"), []),
    orElse(fetchContent<Collection[]>("/collections"), []),
  ]);
  const category = categories.find((c) => c.slug === filters.category)?.name;
  const collection = collections.find((c) => c.slug === filters.collection)?.name;
  const title = category || collection || (filters.sale ? "On sale" : filters.tryon ? "Virtual try-on" : filters.featured ? "Featured" : "Shop all");
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  return { filters, categories, collections, category, collection, title, page };
}

function url(filters: Filters, page = 1) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]);
  if (page > 1) query.set("page", String(page));
  return `/products${query.size ? `?${query}` : ""}`;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { filters, title, category } = await load(searchParams);
  return {
    title: category ? `${category} — shop online in Pakistan` : title === "Shop all" ? "Shop women's formal wear in Pakistan" : title,
    description: `Browse ${category ? category.toLowerCase() : "tailored suits, blazers and formal wear"} with custom sizing and delivery across Pakistan.`,
    alternates: { canonical: url(category ? { category: filters.category } : {}) },
    // Search results are endless, so search engines should not list them.
    robots: filters.search ? { index: false } : undefined,
  };
}

export default async function ProductListingPage({ searchParams }: Props) {
  const { filters, categories, collections, category, collection, title, page } = await load(searchParams);
  const query = new URLSearchParams({ page: String(page), limit: "12" });
  for (const key of ["category", "collection", "search", "sort", "featured"] as const) {
    const value = filters[key];
    if (value) query.set(key, value);
  }
  if (filters.sale) query.set("onSale", "true");
  if (filters.tryon) query.set("tryOn", "true");
  const { products, total, pages } = await fetchProducts<ProductPage>(`?${query}`);

  const active = [
    { key: "category" as const, label: category ?? filters.category },
    { key: "collection" as const, label: collection ?? filters.collection },
    { key: "search" as const, label: `“${filters.search}”` },
    { key: "sale" as const, label: "On sale" },
    { key: "tryon" as const, label: "Virtual try-on" },
    { key: "featured" as const, label: "Featured" },
  ].filter((f) => filters[f.key]);

  const item = (selected: boolean) => `block py-1.5 text-sm ${selected ? "text-varkaya-primary font-medium" : "text-varkaya-text hover:text-varkaya-primary"}`;
  const filterLinks = (
    <>
      <form action="/products" className="mb-6 relative" role="search">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-varkaya-text-light" />
        {Object.entries(filters).filter(([k]) => k !== "search").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <input type="search" name="search" key={filters.search} defaultValue={filters.search} maxLength={100} aria-label="Search in products" placeholder="Search in products" className="field pl-9 py-2.5" />
      </form>
      <h2 className="text-sm font-semibold mb-2">Categories</h2>
      <div className="mb-6">
        <Link href={url({ ...filters, category: undefined })} className={item(!filters.category)}>All</Link>
        {categories.map((c) => <Link key={c.id} href={url({ ...filters, category: c.slug })} className={`${item(filters.category === c.slug)} ${c.parentId ? "pl-4" : ""}`}>{c.name}</Link>)}
      </div>
      {collections.length > 0 && (
        <>
          <h2 className="text-sm font-semibold mb-2">Collections</h2>
          <div className="mb-6">
            {collections.map((c) => <Link key={c.id} href={url({ ...filters, collection: filters.collection === c.slug ? undefined : c.slug })} className={item(filters.collection === c.slug)}>{c.name}</Link>)}
          </div>
        </>
      )}
      <Link href={url({ ...filters, sale: filters.sale ? undefined : "true" })} className={item(!!filters.sale)}>On sale</Link>
      <Link href={url({ ...filters, tryon: filters.tryon ? undefined : "true" })} className={item(!!filters.tryon)}>Virtual try-on</Link>
    </>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <h1 className="font-heading text-3xl sm:text-5xl font-light text-center">{title}</h1>
      <div className="flex items-center justify-between gap-4 my-6">
        <p className="text-sm text-varkaya-text-light">{total} {total === 1 ? "product" : "products"}</p>
        <SortSelect value={SORTS.find((s) => s.value === filters.sort)?.value ?? "newest"} options={SORTS.map((s) => ({ ...s, href: url({ ...filters, sort: s.value }) }))} />
      </div>
      <details className="lg:hidden border border-varkaya-primary/20 bg-white mb-6">
        <summary className="px-4 py-3 text-sm font-medium cursor-pointer">Filters{active.length > 0 && ` (${active.length})`}</summary>
        <div className="px-4 pb-4 pt-2">{filterLinks}</div>
      </details>

      <div className="flex gap-10">
        <aside className="w-56 flex-shrink-0 hidden lg:block">{filterLinks}</aside>
        <div className="flex-1 min-w-0">
          {active.length > 0 && (
            <div className="flex items-center gap-2 mb-6 flex-wrap">
              {active.map((f) => <Link key={f.key} href={url({ ...filters, [f.key]: undefined })} aria-label={`Remove filter ${f.label}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-varkaya-primary/10 text-xs text-varkaya-primary hover:bg-varkaya-primary/20">{f.label}<X size={12} /></Link>)}
              <Link href="/products" className="text-xs text-varkaya-text-light hover:text-varkaya-primary ml-1">Clear all</Link>
            </div>
          )}
          {products.length > 0 ? <ProductGrid products={products} columns={3} /> : (
            <div className="text-center py-20 text-sm text-varkaya-text-light">
              <p className="mb-4">No products match these filters.</p>
              <Link href="/products" className="text-varkaya-primary hover:underline">Show all products</Link>
            </div>
          )}
          <Pagination page={page} pages={pages} href={(p) => url(filters, p)} />
        </div>
      </div>
    </div>
  );
}
