import { searchProducts } from "@/lib/api";
import Link from "next/link";
import { SearchForm } from "./search-form";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  images: { url: string }[];
  category: { name: string; slug: string } | null;
  designer: { name: string; slug: string } | null;
}

export const metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = params.q || "";
  const page = Number(params.page) || 1;

  let products: Product[] = [];
  let total = 0;
  let pages = 1;
  let parsed: { colors?: string[]; categories?: string[]; maxPrice?: number; minPrice?: number } = {};

  if (query) {
    try {
      const result = await searchProducts<{
        products: Product[];
        total: number;
        pages: number;
        parsed?: typeof parsed;
      }>(query, page);
      products = result.products;
      total = result.total;
      pages = result.pages;
      parsed = result.parsed || {};
    } catch {}
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-12">
      <div className="text-center mb-6 sm:mb-10">
        <h1 className="font-heading text-2xl sm:text-4xl font-light mb-4 sm:mb-6">Search</h1>
        <SearchForm initialQuery={query} />
      </div>

      {query && (
        <div className="mb-8 text-center">
          <p className="text-sm text-varkaya-text-light">
            {total} {total === 1 ? "result" : "results"} for &ldquo;{query}&rdquo;
          </p>
          {((parsed.colors && parsed.colors.length > 0) || (parsed.categories && parsed.categories.length > 0) || parsed.maxPrice) && (
            <div className="flex justify-center gap-2 mt-3">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider">AI detected:</span>
              {parsed.colors?.map((c) => (
                <span key={c} className="px-2 py-0.5 bg-varkaya-primary/10 text-varkaya-primary text-[10px] rounded-full capitalize">{c}</span>
              ))}
              {parsed.categories?.map((c) => (
                <span key={c} className="px-2 py-0.5 bg-varkaya-green/10 text-varkaya-green text-[10px] rounded-full capitalize">{c}</span>
              ))}
              {parsed.maxPrice && (
                <span className="px-2 py-0.5 bg-varkaya-gold/10 text-varkaya-gold text-[10px] rounded-full">Under Rs. {parsed.maxPrice.toLocaleString()}</span>
              )}
            </div>
          )}
        </div>
      )}

      {products.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="group"
            >
              <div className="aspect-[3/4] bg-gray-100 mb-3 overflow-hidden">
                {product.images[0] && (
                  <img
                    src={product.images[0].url}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                )}
              </div>
              <div className="text-sm font-medium">{product.name}</div>
              {product.designer && (
                <div className="text-xs text-varkaya-text-light mt-0.5">
                  by {product.designer.name}
                </div>
              )}
              <div className="mt-1.5">
                <span className="text-sm font-semibold">
                  Rs. {Number(product.price).toLocaleString()}
                </span>
                {product.compareAtPrice && (
                  <span className="text-xs text-varkaya-text-light line-through ml-2">
                    Rs. {Number(product.compareAtPrice).toLocaleString()}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {query && products.length === 0 && (
        <div className="text-center py-16">
          <div className="text-varkaya-text-light mb-4">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="mx-auto mb-4 opacity-30"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M16 16l5 5" />
            </svg>
          </div>
          <p className="text-sm text-varkaya-text-light">
            No products found for &ldquo;{query}&rdquo;
          </p>
          <p className="text-xs text-varkaya-text-light mt-2">
            Try a different search term or{" "}
            <Link href="/products" className="text-varkaya-primary hover:underline">
              browse all products
            </Link>
          </p>
        </div>
      )}

      {!query && (
        <div className="text-center py-16">
          <p className="text-sm text-varkaya-text-light">
            Start typing to search our collection of Pakistani fashion
          </p>
          <div className="flex justify-center gap-2 sm:gap-3 mt-6 flex-wrap px-4">
            {["Kurta", "Lawn", "Silk", "Formal dress", "Under 5000", "Summer"].map((term) => (
              <Link
                key={term}
                href={`/search?q=${term}`}
                className="px-3 sm:px-4 py-2 border border-varkaya-primary/10 text-xs sm:text-sm text-varkaya-text hover:border-varkaya-primary hover:text-varkaya-primary transition-colors"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex justify-center gap-2 mt-12">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/search?q=${query}&page=${p}`}
              className={`w-8 h-8 flex items-center justify-center text-xs ${
                p === page
                  ? "bg-varkaya-primary text-white"
                  : "border border-varkaya-primary/10 text-varkaya-text hover:border-varkaya-primary"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
