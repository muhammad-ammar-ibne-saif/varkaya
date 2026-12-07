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
  designer: { name: string } | null;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  _count: { products: number };
}

export default async function ProductListingPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.sort) query.set("sort", params.sort);
  if (params.page) query.set("page", params.page);
  query.set("limit", "12");

  const [{ products, total, pages }, categories] = await Promise.all([
    fetchProducts<{ products: Product[]; total: number; pages: number }>(`?${query}`),
    fetchContent<Category[]>("/categories"),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="font-heading text-4xl font-light">Shop All</h1>
        <p className="text-sm text-varkaya-text-light mt-2">{total} products</p>
      </div>

      <div className="flex gap-10">
        {/* Sidebar Filters */}
        <aside className="w-56 flex-shrink-0">
          <h3 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-3">Categories</h3>
          <div className="space-y-1.5">
            <Link
              href="/products"
              className={`block text-sm ${!params.category ? "text-varkaya-primary font-medium" : "text-varkaya-text hover:text-varkaya-primary"}`}
            >
              All Products
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className={`block text-sm ${params.category === cat.slug ? "text-varkaya-primary font-medium" : "text-varkaya-text hover:text-varkaya-primary"}`}
              >
                {cat.name} <span className="text-xs text-varkaya-text-light">({cat._count.products})</span>
              </Link>
            ))}
          </div>

          <h3 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-3 mt-8">Sort By</h3>
          <div className="space-y-1.5">
            {[
              { label: "Newest", value: "newest" },
              { label: "Price: Low to High", value: "price_asc" },
              { label: "Price: High to Low", value: "price_desc" },
            ].map((opt) => (
              <Link
                key={opt.value}
                href={`/products?sort=${opt.value}${params.category ? `&category=${params.category}` : ""}`}
                className={`block text-sm ${params.sort === opt.value ? "text-varkaya-primary font-medium" : "text-varkaya-text hover:text-varkaya-primary"}`}
              >
                {opt.label}
              </Link>
            ))}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1">
          <div className="grid grid-cols-3 gap-6">
            {products.map((product) => (
              <Link key={product.id} href={`/products/${product.slug}`} className="group">
                <div className="relative">
                  <div className="aspect-[3/4] bg-gray-100 mb-3 overflow-hidden group-hover:opacity-90 transition-opacity">
                    {product.images[0] && <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover" />}
                  </div>
                  {product.aiTryOnEnabled && (
                    <span className="absolute top-3 right-3 px-2 py-1 bg-varkaya-dark/80 text-varkaya-cream text-[9px] tracking-wider uppercase">
                      AI Try-On
                    </span>
                  )}
                </div>
                <div className="text-sm font-medium">{product.name}</div>
                {product.designer && (
                  <div className="text-xs text-varkaya-text-light mt-0.5">by {product.designer.name}</div>
                )}
                <div className="mt-1.5">
                  <span className="text-sm font-semibold">Rs. {Number(product.price).toLocaleString()}</span>
                  {product.compareAtPrice && (
                    <span className="text-xs text-varkaya-text-light line-through ml-2">
                      Rs. {Number(product.compareAtPrice).toLocaleString()}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {products.length === 0 && (
            <div className="text-center py-20 text-varkaya-text-light text-sm">No products found.</div>
          )}

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex justify-center gap-2 mt-12">
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={`/products?page=${p}${params.category ? `&category=${params.category}` : ""}${params.sort ? `&sort=${params.sort}` : ""}`}
                  className={`w-8 h-8 flex items-center justify-center text-xs ${
                    String(p) === (params.page || "1")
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
      </div>
    </div>
  );
}
