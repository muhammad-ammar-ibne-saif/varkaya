import type { ProductSummary } from "@/lib/types";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, columns = 4 }: { products: ProductSummary[]; columns?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-7 lg:gap-x-4 lg:gap-y-14 ${columns === 4 ? "xl:grid-cols-4" : ""}`}>
      {products.map((product) => <ProductCard key={product.id} product={product} />)}
    </div>
  );
}
