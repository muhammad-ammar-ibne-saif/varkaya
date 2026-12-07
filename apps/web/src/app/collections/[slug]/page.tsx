import { fetchContent } from "@/lib/api";
import Link from "next/link";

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

interface CollectionDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  products: Product[];
}

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = await fetchContent<CollectionDetail>(`/collections/${slug}`);

  return (
    <div>
      {/* Hero banner */}
      <div className="relative h-72 flex items-center justify-center overflow-hidden">
        {collection.imageUrl ? (
          <img
            src={collection.imageUrl}
            alt={collection.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-varkaya-dark to-[#3A1E24]" />
        )}
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative z-10 text-center">
          <div className="text-[10px] tracking-[0.2em] uppercase text-white/50 mb-2">
            Collection
          </div>
          <h1 className="font-heading text-5xl font-light text-white">
            {collection.name}
          </h1>
          {collection.description && (
            <p className="text-sm text-white/60 mt-3 max-w-lg mx-auto">
              {collection.description}
            </p>
          )}
          <p className="text-xs text-white/40 mt-3">
            {collection.products.length}{" "}
            {collection.products.length === 1 ? "piece" : "pieces"}
          </p>
        </div>
      </div>

      {/* Product grid */}
      <div className="max-w-7xl mx-auto px-8 py-12">
        <div className="grid grid-cols-4 gap-6">
          {collection.products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="group"
            >
              <div className="aspect-[3/4] bg-gray-100 mb-3 overflow-hidden group-hover:opacity-90 transition-opacity">
                {product.images[0] && (
                  <img
                    src={product.images[0].url}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="text-sm font-medium">{product.name}</div>
              {product.designer && (
                <Link
                  href={`/designers/${product.designer.slug}`}
                  className="text-xs text-varkaya-text-light mt-0.5 hover:text-varkaya-primary block"
                  onClick={(e) => e.stopPropagation()}
                >
                  by {product.designer.name}
                </Link>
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

        {collection.products.length === 0 && (
          <div className="text-center py-20 text-varkaya-text-light text-sm">
            No products in this collection yet.
          </div>
        )}
      </div>
    </div>
  );
}
