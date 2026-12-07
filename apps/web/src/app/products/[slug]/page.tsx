import { fetchProducts } from "@/lib/api";
import Link from "next/link";
import { ProductDetails } from "./product-details";

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  aiTryOnEnabled: boolean;
  images: { id: string; url: string; alt: string | null }[];
  category: { name: string; slug: string } | null;
  designer: { name: string; slug: string; university: string | null } | null;
  variants: {
    id: string;
    size: string | null;
    color: string | null;
    colorHex: string | null;
    stock: number;
  }[];
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchProducts<Product>(`/${slug}`);

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-varkaya-text-light mb-8">
        <Link href="/" className="hover:text-varkaya-primary">
          Home
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-varkaya-primary">
          Shop
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/products?category=${product.category.slug}`}
              className="hover:text-varkaya-primary"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-varkaya-text">{product.name}</span>
      </nav>

      <ProductDetails product={product} />
    </div>
  );
}
