import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGrid } from "@/components/product-grid";
import { fetchProducts, orElse, orNull } from "@/lib/api";
import { absoluteUrl, API_URL, formatPrice, imageUrl, jsonLd, SITE_URL } from "@/lib/format";
import { getAiSettings, getShipping, getSite } from "@/lib/site";
import type { ProductPage, ProductSummary } from "@/lib/types";
import { ClothesRail } from "@/components/home/clothes-rail";
import { standardRail } from "@/components/home/sections";
import { BLOCKS } from "@/lib/standard-clothes";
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
  const [suggested, shipping, { brandName, sizeCharts }, matches] = await Promise.all([
    orElse(getRecommendations(product.id), []), getShipping(), getSite(),
    // Chosen by hand in the admin panel, so these really go together.
    Promise.all(matchSlugs(product).slice(0, 5).map((slug) => orElse(getProduct(slug), null))),
  ]);
  const look = matches.filter((m): m is Product => !!m && m.id !== product.id);
  const recommendations = suggested.filter((r) => !look.some((l) => l.id === r.id));
  const slug = product.category?.slug ?? "";
  const kind = slug === "shirts" ? "shirt" : /pants|trousers/.test(slug) ? "trousers" : null;
  // Without pieces chosen by hand, a shirt is shown with trousers and trousers with a shirt.
  const partners: ProductSummary[] = look.length ? look : kind ? (await orElse(fetchProducts<ProductPage>(`?category=${kind === "shirt" ? "bottoms" : "shirts"}&limit=2`), { products: [], total: 0, page: 1, pages: 0 })).products : [];
  // One partner, a scarf and a tie are enough to choose from.
  const wanted = [...new Set([...partners.slice(0, look.length || 1).map((p) => p.slug), "scarf", "tie"])].filter((s) => s !== product.slug);
  const extras = (await Promise.all(wanted.slice(0, 5).map((s) => orElse(getProduct(s), null)))).filter((p): p is Product => !!p);
  const rail = await standardRail(product.slug);
  const others = recommendations;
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
    <div className="flex flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      <ProductDetails key={product.id} product={product} extras={extras} freeAbove={shipping.freeAbove} estimatedDays={shipping.estimatedDays} chart={chart} kind={kind} />
      {rail.length > 2 ? <ClothesRail title="Goes with it" items={rail} background={BLOCKS.clay} /> : others.length > 0 && (
        <section className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pb-16 lg:pb-28">
          <h2 className="display mb-7 lg:mb-12">You may also like</h2>
          <ProductGrid products={others} />
        </section>
      )}
    </div>
  );
}
