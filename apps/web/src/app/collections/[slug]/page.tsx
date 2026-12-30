import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGrid } from "@/components/product-grid";
import { fetchContent, orNull } from "@/lib/api";
import { imageUrl } from "@/lib/format";
import type { Collection, ProductSummary } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

// Kept after the first visit and refreshed in the background, like the product pages.
export const generateStaticParams = () => [];

const getCollection = cache((slug: string) => orNull(fetchContent<Collection & { products: ProductSummary[] }>(`/collections/${slug}`)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return { title: "Collection not found", robots: { index: false } };
  return { title: collection.name, description: collection.description || `Shop the ${collection.name} collection with delivery across Pakistan.` };
}

export default async function CollectionPage({ params }: Props) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  const { name, description, products } = collection;
  return (
    <>
      <div className={`relative flex items-center justify-center overflow-hidden px-4 text-center ${collection.imageUrl ? "min-h-80 py-14 bg-varkaya-dark text-white" : "py-16 sm:py-24 bg-[#E1E3E0]"}`}>
        {collection.imageUrl && <img src={imageUrl(collection.imageUrl, 2000)} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        {collection.imageUrl && <div className="absolute inset-0 bg-black/40" />}
        <div className="relative">
          <h1 className="font-heading text-4xl sm:text-6xl font-normal text-balance">{name}</h1>
          {description && <p className="text-sm sm:text-base opacity-85 mt-3 max-w-lg mx-auto">{description}</p>}
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
        {products.length > 0 ? <ProductGrid products={products} /> : <div className="text-center py-16"><p className="text-varkaya-text mb-7">The pieces of this collection are on their way.</p><Link href="/#newsletter" className="btn-outline">Tell me first</Link></div>}
      </div>
    </>
  );
}
