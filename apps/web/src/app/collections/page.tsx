import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { fetchContent } from "@/lib/api";
import { imageUrl } from "@/lib/format";
import type { Collection } from "@/lib/types";

export const metadata: Metadata = { title: "Collections", description: "Curated collections of women's formal wear, office wear and occasion wear." };

export default async function CollectionsPage() {
  const collections = await fetchContent<Collection[]>("/collections");
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <PageHeader title="Our collections" />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
        {collections.map((c) => (
          <Link key={c.id} href={`/collections/${c.slug}`} className="group relative aspect-[4/5] overflow-hidden bg-varkaya-dark">
            {c.imageUrl && <img src={imageUrl(c.imageUrl, 800)} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-4 sm:p-6 text-white">
              <h2 className="font-heading text-xl sm:text-3xl font-light">{c.name}</h2>
              {c.description && <p className="hidden sm:block text-sm text-white/85 mt-1 line-clamp-2">{c.description}</p>}
              <p className="text-xs text-white/85 mt-2">{c._count.products} {c._count.products === 1 ? "piece" : "pieces"}</p>
            </div>
          </Link>
        ))}
      </div>
      {collections.length === 0 && <p className="text-center py-16 text-sm text-varkaya-text-light">There are no collections yet. <Link href="/products" className="text-varkaya-primary underline">See all products</Link></p>}
    </div>
  );
}
