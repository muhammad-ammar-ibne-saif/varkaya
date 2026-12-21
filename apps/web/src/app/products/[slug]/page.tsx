import { fetchProducts } from "@/lib/api";
import Link from "next/link";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetails } from "./product-details";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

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

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await fetchProducts<Product>(`/${slug}`);
    const imageUrl = product.images[0]?.url ? (product.images[0].url.startsWith("http") ? product.images[0].url : `${API_URL}${product.images[0].url}`) : undefined;
    return {
      title: product.name,
      description: product.description || `Shop ${product.name} by ${product.designer?.name || "Varkaya"} — Rs. ${Number(product.price).toLocaleString()}`,
      openGraph: {
        title: product.name,
        description: product.description || `Rs. ${Number(product.price).toLocaleString()}`,
        url: `${BASE_URL}/products/${product.slug}`,
        images: imageUrl ? [{ url: imageUrl, alt: product.name }] : undefined,
        type: "website",
      },
    };
  } catch {
    return { title: "Product" };
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let product: Product;
  try {
    product = await fetchProducts<Product>(`/${slug}`);
  } catch {
    notFound();
  }

  const inStock = product.variants.some((v) => v.stock > 0);
  const imageUrl = product.images[0]?.url ? (product.images[0].url.startsWith("http") ? product.images[0].url : `${API_URL}${product.images[0].url}`) : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: imageUrl,
    url: `${BASE_URL}/products/${product.slug}`,
    brand: { "@type": "Brand", name: product.designer?.name || "Varkaya" },
    category: product.category?.name,
    offers: {
      "@type": "Offer",
      price: Number(product.price),
      priceCurrency: "PKR",
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${BASE_URL}/products/${product.slug}`,
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-varkaya-text-light mb-6 sm:mb-8 overflow-x-auto">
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
