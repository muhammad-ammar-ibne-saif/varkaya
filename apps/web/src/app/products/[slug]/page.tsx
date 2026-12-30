import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGrid } from "@/components/product-grid";
import { fetchProducts, orElse, orNull } from "@/lib/api";
import { absoluteUrl, API_URL, formatPrice, imageUrl, jsonLd, SITE_URL } from "@/lib/format";
import { getAiSettings, getShipping, getSite } from "@/lib/site";
import type { ProductPage, ProductSummary } from "@/lib/types";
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
  const slug = product.category?.slug ?? "";
  const parent = categories.find((c) => c.id === product.category?.parentId)?.slug ?? product.category?.slug ?? "";
  const kind = slug === "shirts" ? "shirt" : /pants|trousers/.test(slug) ? "trousers" : null;
  // Without pieces chosen by hand, a shirt is shown with trousers and trousers with a shirt.
  const partners: ProductSummary[] = look.length ? look : kind ? (await orElse(fetchProducts<ProductPage>(`?category=${kind === "shirt" ? "bottoms" : "shirts"}&limit=2`), { products: [], total: 0, page: 1, pages: 0 })).products : [];
  // One row of suggestions is enough.
  const others = partners.length ? [] : recommendations;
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
      <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-x-2 text-sm text-varkaya-text-light px-4 sm:px-8 lg:px-12 pb-3 pt-1">
        {crumbs.map((c) => <span key={c.href} className="flex gap-2"><Link href={c.href} className="hover:text-varkaya-primary">{c.name}</Link>/</span>)}
        <span className="text-varkaya-text">{product.name}</span>
      </nav>

      <ProductDetails key={product.id} product={product} tryOn={ai.tryOnEnabled && product.aiTryOnEnabled && product.images.length > 0} freeAbove={shipping.freeAbove} estimatedDays={shipping.estimatedDays} chart={chart} lowerBody={parent === "bottoms"} kind={kind} />

      {partners.length > 0 && (
        <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-14 lg:pb-32">
          <h2 className="font-heading text-4xl sm:text-6xl leading-[1.04] mb-7 lg:mb-12">Wear it with</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-8">
            {partners.slice(0, 2).map((p) => (
              <Link key={p.id} href={`/products/${p.slug}`} className="group">
                <div className="aspect-[4/5] overflow-hidden bg-varkaya-gold/15">{p.images[0] && <img src={imageUrl(p.images[0].url, 1000)} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700" />}</div>
                <p className="mt-3.5 sm:text-lg flex flex-col sm:flex-row justify-between gap-x-4 text-varkaya-dark"><span className="group-hover:underline underline-offset-4">{p.name}</span><span className="font-medium whitespace-nowrap">{formatPrice(p.price)}</span></p>
                <p className="text-varkaya-text-light">{formatPrice(Number(p.price) + Number(product.price))} together</p>
              </Link>
            ))}
          </div>
          {look.length > 0 && <div className="mt-10 max-w-2xl"><LookPieces pieces={look} /></div>}
        </section>
      )}

      {others.length > 0 && (
        <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pb-20 lg:pb-32">
          <h2 className="font-heading text-4xl sm:text-6xl leading-[1.04] mb-7 lg:mb-12">You may also like</h2>
          <ProductGrid products={others} />
        </section>
      )}
    </div>
  );
}
