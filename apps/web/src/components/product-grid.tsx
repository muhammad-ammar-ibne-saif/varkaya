"use client";

import { ProductCard } from "./product-card";

interface ProductData {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  images: { url: string }[];
  designer: { name: string } | null;
  aiTryOnEnabled?: boolean;
  variants?: { color: string | null; colorHex: string | null }[];
}

function extractColors(product: ProductData) {
  if (!product.variants) return [];
  const seen = new Set<string>();
  return product.variants
    .filter((v) => v.color && v.colorHex && !seen.has(v.color!) && (seen.add(v.color!), true))
    .map((v) => ({ color: v.color!, hex: v.colorHex! }));
}

export function ProductGrid({ products, columns = "2-3" }: { products: ProductData[]; columns?: "2-3" | "2-4" }) {
  const gridCls = columns === "2-4"
    ? "grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5"
    : "grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5";

  return (
    <div className={gridCls}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          id={product.id}
          name={product.name}
          slug={product.slug}
          price={Number(product.price)}
          compareAtPrice={product.compareAtPrice}
          image={product.images[0]?.url}
          designer={product.designer?.name}
          aiTryOnEnabled={product.aiTryOnEnabled}
          colors={extractColors(product)}
        />
      ))}
    </div>
  );
}
