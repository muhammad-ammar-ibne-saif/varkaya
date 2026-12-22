import type { ProductSummary } from "@/lib/types";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, columns = 4 }: { products: ProductSummary[]; columns?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5 ${columns === 4 ? "lg:grid-cols-4" : ""}`}>
      {products.map((product) => <ProductCard key={product.id} product={product} />)}
    </div>
  );
}
