import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGrid } from "@/components/product-grid";
import { fetchContent, orNull } from "@/lib/api";
import { imageUrl } from "@/lib/format";
import type { Collection, ProductSummary } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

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
      <div className="relative min-h-72 flex items-center justify-center overflow-hidden bg-varkaya-dark px-4 py-14 text-center text-white">
        {collection.imageUrl && <img src={imageUrl(collection.imageUrl, 2000)} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-black/45" />
        <div className="relative">
          <h1 className="font-heading text-4xl sm:text-5xl font-light">{name}</h1>
          {description && <p className="text-sm text-white/85 mt-3 max-w-lg mx-auto">{description}</p>}
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
        {products.length > 0 ? <ProductGrid products={products} /> : <p className="text-center py-16 text-sm text-varkaya-text-light">New pieces are on their way. <Link href="/products" className="text-varkaya-primary underline">See all products</Link></p>}
      </div>
    </>
  );
}
