import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGrid } from "@/components/product-grid";
import { fetchProducts, orElse, orNull } from "@/lib/api";
import { absoluteUrl, API_URL, formatPrice, imageUrl, jsonLd, SITE_URL } from "@/lib/format";
import { getAiSettings, getShipping, getSite } from "@/lib/site";
import type { ProductSummary } from "@/lib/types";
import { LookPieces } from "@/components/look-card";
import { getCategories } from "@/lib/catalog";
import { isComingSoon, type Product } from "@/lib/product";
import { matchSlugs } from "@/lib/product-info";
import { ProductDetails } from "./product-details";

type Props = { params: Promise<{ slug: string }> };

// Pages are made on the first visit and then kept, instead of being made again for every visitor.
// They are refreshed in the background every 30 seconds at most, and stay up while the API is down.
export const generateStaticParams = () => [];

const getProduct = cache((slug: string) => orNull(fetchProducts<Product>(`/${slug}`)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Product not found", robots: { index: false } };
  const description = product.description?.slice(0, 160) || `Shop ${product.name} for ${formatPrice(product.price)}, with delivery across Pakistan.`;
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
  const [suggested, ai, shipping, { brandName, sizeCharts }, categories, matches] = await Promise.all([
    orElse(getRecommendations(product.id), []), getAiSettings(), getShipping(), getSite(), getCategories(),
    // Chosen by hand in the admin panel, so these really go together.
    Promise.all(matchSlugs(product).slice(0, 5).map((slug) => orElse(getProduct(slug), null))),
  ]);
  const look = matches.filter((m): m is Product => !!m && m.id !== product.id);
  const recommendations = suggested.filter((r) => !look.some((l) => l.id === r.id));
  const parent = categories.find((c) => c.id === product.category?.parentId)?.slug ?? product.category?.slug ?? "";
  const chart = sizeCharts.find((c) => Array.isArray(c?.rows) && c.rows.every(Array.isArray) && !/^men/i.test(c.name))?.rows ?? [];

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
        "@type": "Product", name: product.name, description: product.description || undefined, url,
        image: product.images.map((i) => absoluteUrl(imageUrl(i.url))),
        brand: { "@type": "Brand", name: brandName },
        category: product.category?.name,
        // Search engines should not list a price for something that is not for sale yet.
        offers: isComingSoon(product) ? undefined : {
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

      <ProductDetails key={product.id} product={product} tryOn={ai.tryOnEnabled && product.aiTryOnEnabled && product.images.length > 0} freeAbove={shipping.freeAbove} estimatedDays={shipping.estimatedDays} chart={chart} lowerBody={parent === "bottoms"} />

      {look.length > 0 && (
        <section className="mt-20 border-t border-varkaya-dark/10 pt-14 max-w-2xl mx-auto">
          <h2 className="font-heading text-4xl font-light text-center mb-8">Complete the look</h2>
          <LookPieces pieces={look} />
        </section>
      )}

      {recommendations.length > 0 && (
        <section className="mt-20 border-t border-varkaya-dark/10 pt-14">
          <h2 className="font-heading text-4xl font-light text-center mb-10">You may also like</h2>
          <ProductGrid products={recommendations} />
        </section>
      )}
    </div>
  );
}
