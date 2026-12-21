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
    const category = product.category?.name || "Formal Wear";
    const designer = product.designer?.name || "Varkaya";
    const price = `Rs. ${Number(product.price).toLocaleString()}`;
    const desc = product.description || `Shop ${product.name} — premium ${category.toLowerCase()} by ${designer}. ${price}. Custom sizing available. Free shipping over Rs. 5,000.`;
    return {
      title: `${product.name} — ${category} by ${designer}`,
      description: desc,
      keywords: [`${product.name}`, `${category} Pakistan`, "women formal wear", "buy online Pakistan", designer, "custom size formal wear"],
      openGraph: {
        title: `${product.name} — ${price}`,
        description: desc,
        url: `${BASE_URL}/products/${product.slug}`,
        images: imageUrl ? [{ url: imageUrl, alt: product.name, width: 800, height: 800 }] : undefined,
        type: "website",
      },
      twitter: { card: "summary_large_image", title: product.name, description: desc },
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

  const breadcrumbItems = [
    { "@type": "ListItem" as const, position: 1, name: "Home", item: BASE_URL },
    { "@type": "ListItem" as const, position: 2, name: "Shop", item: `${BASE_URL}/products` },
    ...(product.category ? [{ "@type": "ListItem" as const, position: 3, name: product.category.name, item: `${BASE_URL}/products?category=${product.category.slug}` }] : []),
    { "@type": "ListItem" as const, position: product.category ? 4 : 3, name: product.name },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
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
          seller: { "@type": "Organization", name: "Varkaya" },
          shippingDetails: { "@type": "OfferShippingDetails", shippingDestination: { "@type": "DefinedRegion", addressCountry: "PK" } },
        },
      },
      { "@type": "BreadcrumbList", itemListElement: breadcrumbItems },
    ],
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
