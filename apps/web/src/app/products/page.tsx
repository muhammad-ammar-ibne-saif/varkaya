import { fetchProducts, fetchContent } from "@/lib/api";
import Link from "next/link";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  aiTryOnEnabled: boolean;
  images: { url: string }[];
  category: { name: string; slug: string } | null;
  designer: { name: string; slug: string } | null;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  _count: { products: number };
}

interface Collection {
  id: string;
  name: string;
  slug: string;
  _count: { products: number };
}

export default async function ProductListingPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    collection?: string;
    sort?: string;
    search?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.collection) query.set("collection", params.collection);
  if (params.sort) query.set("sort", params.sort);
  if (params.search) query.set("search", params.search);
  if (params.page) query.set("page", params.page);
  query.set("limit", "12");

  const [{ products, total, pages }, categories, collections] =
    await Promise.all([
      fetchProducts<{ products: Product[]; total: number; pages: number }>(`?${query}`),
      fetchContent<Category[]>("/categories"),
      fetchContent<Collection[]>("/collections"),
    ]);

  const currentPage = Number(params.page) || 1;

  function buildUrl(overrides: Record<string, string | undefined>) {
    const p = { ...params, ...overrides, page: undefined };
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(p)) {
      if (v) q.set(k, v);
    }
    const qs = q.toString();
    return `/products${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-12">
      {/* Header */}
      <div className="text-center mb-6 sm:mb-10">
        <h1 className="font-heading text-2xl sm:text-4xl font-light">
          {params.category
            ? categories.find((c) => c.slug === params.category)?.name || "Shop"
            : params.collection
              ? collections.find((c) => c.slug === params.collection)?.name || "Collection"
              : "Shop All"}
        </h1>
        <p className="text-sm text-varkaya-text-light mt-2">{total} {total === 1 ? "product" : "products"}</p>
      </div>

      {/* Mobile filter/sort row */}
      <div className="flex gap-2 mb-4 lg:hidden overflow-x-auto pb-2">
        <div className="flex gap-1.5 flex-shrink-0">
          <Link href="/products" className={`px-3 py-1.5 text-[10px] tracking-wider uppercase border rounded-full ${!params.category && !params.collection ? "border-varkaya-primary text-varkaya-primary bg-varkaya-primary/5" : "border-gray-200 text-varkaya-text"}`}>All</Link>
          {categories.map((cat) => (
            <Link key={cat.id} href={buildUrl({ category: cat.slug, collection: undefined })} className={`px-3 py-1.5 text-[10px] tracking-wider uppercase border rounded-full whitespace-nowrap ${params.category === cat.slug ? "border-varkaya-primary text-varkaya-primary bg-varkaya-primary/5" : "border-gray-200 text-varkaya-text"}`}>
              {cat.name}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex gap-8 lg:gap-10">
        {/* Sidebar - hidden on mobile */}
        <aside className="w-56 flex-shrink-0 hidden lg:block">
          <form action="/products" method="GET" className="mb-8">
            <div className="relative">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="absolute left-3 top-1/2 -translate-y-1/2 text-varkaya-text-light"><circle cx="11" cy="11" r="7" /><path d="M16 16l5 5" /></svg>
              <input type="text" name="search" defaultValue={params.search} placeholder="Filter products..." className="w-full pl-9 pr-3 py-2 border border-varkaya-primary/10 text-sm focus:outline-none focus:border-varkaya-primary" />
            </div>
          </form>

          <h3 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-3">Categories</h3>
          <div className="space-y-1.5 mb-8">
            <Link href={buildUrl({ category: undefined })} className={`block text-sm ${!params.category ? "text-varkaya-primary font-medium" : "text-varkaya-text hover:text-varkaya-primary"}`}>All Products</Link>
            {categories.map((cat) => (
              <Link key={cat.id} href={buildUrl({ category: cat.slug })} className={`block text-sm ${params.category === cat.slug ? "text-varkaya-primary font-medium" : "text-varkaya-text hover:text-varkaya-primary"}`}>
                {cat.name} <span className="text-xs text-varkaya-text-light">({cat._count.products})</span>
              </Link>
            ))}
          </div>

          <h3 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-3">Collections</h3>
          <div className="space-y-1.5 mb-8">
            {collections.map((col) => (
              <Link key={col.id} href={buildUrl({ collection: col.slug, category: undefined })} className={`block text-sm ${params.collection === col.slug ? "text-varkaya-primary font-medium" : "text-varkaya-text hover:text-varkaya-primary"}`}>
                {col.name} <span className="text-xs text-varkaya-text-light">({col._count.products})</span>
              </Link>
            ))}
          </div>

          <h3 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-3">Sort by</h3>
          <div className="space-y-1.5">
            {[{ label: "Newest", value: "newest" }, { label: "Price: Low to High", value: "price_asc" }, { label: "Price: High to Low", value: "price_desc" }].map((opt) => (
              <Link key={opt.value} href={buildUrl({ sort: opt.value })} className={`block text-sm ${params.sort === opt.value ? "text-varkaya-primary font-medium" : "text-varkaya-text hover:text-varkaya-primary"}`}>{opt.label}</Link>
            ))}
          </div>
        </aside>

        {/* Product grid */}
        <div className="flex-1 min-w-0">
          {(params.category || params.collection || params.search) && (
            <div className="flex items-center gap-2 mb-4 sm:mb-6 flex-wrap">
              <span className="text-xs text-varkaya-text-light">Filters:</span>
              {params.category && (
                <Link href={buildUrl({ category: undefined })} className="inline-flex items-center gap-1 px-3 py-1 bg-varkaya-primary/5 text-xs text-varkaya-primary hover:bg-varkaya-primary/10 transition-colors">
                  {categories.find((c) => c.slug === params.category)?.name}<span className="ml-1">×</span>
                </Link>
              )}
              {params.collection && (
                <Link href={buildUrl({ collection: undefined })} className="inline-flex items-center gap-1 px-3 py-1 bg-varkaya-primary/5 text-xs text-varkaya-primary hover:bg-varkaya-primary/10 transition-colors">
                  {collections.find((c) => c.slug === params.collection)?.name}<span className="ml-1">×</span>
                </Link>
              )}
              {params.search && (
                <Link href={buildUrl({ search: undefined })} className="inline-flex items-center gap-1 px-3 py-1 bg-varkaya-primary/5 text-xs text-varkaya-primary hover:bg-varkaya-primary/10 transition-colors">
                  &ldquo;{params.search}&rdquo;<span className="ml-1">×</span>
                </Link>
              )}
              <Link href="/products" className="text-xs text-varkaya-text-light hover:text-varkaya-primary ml-2">Clear all</Link>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6">
            {products.map((product) => (
              <Link key={product.id} href={`/products/${product.slug}`} className="group">
                <div className="relative">
                  <div className="aspect-[3/4] bg-gray-100 mb-2 sm:mb-3 overflow-hidden">
                    {product.images[0] && <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
                  </div>
                  {product.aiTryOnEnabled && (
                    <span className="absolute top-2 right-2 sm:top-3 sm:right-3 px-1.5 sm:px-2 py-0.5 sm:py-1 bg-varkaya-dark/80 text-varkaya-cream text-[8px] sm:text-[9px] tracking-wider uppercase">AI Try-On</span>
                  )}
                </div>
                <div className="text-xs sm:text-sm font-medium truncate">{product.name}</div>
                {product.designer && <div className="text-[10px] sm:text-xs text-varkaya-text-light mt-0.5 truncate">by {product.designer.name}</div>}
                <div className="mt-1 sm:mt-1.5">
                  <span className="text-xs sm:text-sm font-semibold">Rs. {Number(product.price).toLocaleString()}</span>
                  {product.compareAtPrice && (
                    <span className="text-[10px] sm:text-xs text-varkaya-text-light line-through ml-1.5 sm:ml-2">Rs. {Number(product.compareAtPrice).toLocaleString()}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {products.length === 0 && <div className="text-center py-20 text-varkaya-text-light text-sm">No products found.</div>}

          {pages > 1 && (
            <div className="flex justify-center gap-2 mt-8 sm:mt-12">
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => {
                const pQuery = new URLSearchParams();
                if (params.category) pQuery.set("category", params.category);
                if (params.collection) pQuery.set("collection", params.collection);
                if (params.sort) pQuery.set("sort", params.sort);
                if (params.search) pQuery.set("search", params.search);
                pQuery.set("page", String(p));
                return (
                  <Link key={p} href={`/products?${pQuery}`} className={`w-8 h-8 flex items-center justify-center text-xs ${p === currentPage ? "bg-varkaya-primary text-white" : "border border-varkaya-primary/10 text-varkaya-text hover:border-varkaya-primary"}`}>{p}</Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
