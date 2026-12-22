import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGrid } from "@/components/product-grid";
import { fetchProducts, orElse, orNull } from "@/lib/api";
import { absoluteUrl, API_URL, formatPrice, imageUrl, jsonLd, SITE_URL } from "@/lib/format";
import { getAiSettings, getShipping, getSite } from "@/lib/site";
import type { ProductSummary } from "@/lib/types";
import { Product, ProductDetails } from "./product-details";

type Props = { params: Promise<{ slug: string }> };

const getProduct = cache((slug: string) => orNull(fetchProducts<Product>(`/${slug}`)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Product not found", robots: { index: false } };
  const description = product.description?.slice(0, 160) || `Shop ${product.name} for ${formatPrice(product.price)}. Custom sizing and delivery across Pakistan.`;
  const image = absoluteUrl(imageUrl(product.images[0]?.url, 1200));
  return {
    title: product.name,
    description,
    openGraph: { title: `${product.name} — ${formatPrice(product.price)}`, description, images: image ? [{ url: image, alt: product.name }] : undefined },
    twitter: { card: "summary_large_image", title: product.name, description, images: image ? [image] : undefined },
  };
}

async function getRecommendations(id: string): Promise<ProductSummary[]> {
  if (!(await getAiSettings()).styleMatchEnabled) return [];
  const res = await fetch(`${API_URL}/api/ai/recommendations/${id}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
  return res.ok ? (await res.json()).recommendations.slice(0, 4) : [];
}

export default async function ProductDetailPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const [recommendations, ai, shipping, { brandName }] = await Promise.all([
    orElse(getRecommendations(product.id), []), getAiSettings(), getShipping(), getSite(),
  ]);

  const url = `${SITE_URL}/products/${product.slug}`;
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Shop", href: "/products" },
    ...(product.category ? [{ name: product.category.name, href: `/products?category=${product.category.slug}` }] : []),
  ];
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product", name: product.name, description: product.description ?? undefined, url,
        image: product.images.map((i) => absoluteUrl(imageUrl(i.url))),
        brand: { "@type": "Brand", name: product.designer?.name || brandName },
        category: product.category?.name,
        offers: {
          "@type": "Offer", price: Number(product.price), priceCurrency: "PKR", url,
          availability: `https://schema.org/${product.variants.some((v) => v.stock > 0) ? "InStock" : "OutOfStock"}`,
          seller: { "@type": "Organization", name: brandName },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [...crumbs.map((c) => ({ name: c.name, item: `${SITE_URL}${c.href}` })), { name: product.name }].map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
      },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-x-2 text-xs text-varkaya-text-light mb-6">
        {crumbs.map((c) => <span key={c.href} className="flex gap-2"><Link href={c.href} className="hover:text-varkaya-primary">{c.name}</Link>/</span>)}
        <span className="text-varkaya-text">{product.name}</span>
      </nav>

      <ProductDetails key={product.id} product={product} tryOn={ai.tryOnEnabled && product.aiTryOnEnabled && product.images.length > 0} freeAbove={shipping.freeAbove} estimatedDays={shipping.estimatedDays} />

      {recommendations.length > 0 && (
        <section className="mt-14 border-t border-varkaya-primary/10 pt-10">
          <h2 className="font-heading text-3xl font-light text-center mb-8">You may also like</h2>
          <ProductGrid products={recommendations} />
        </section>
      )}
    </div>
  );
}
