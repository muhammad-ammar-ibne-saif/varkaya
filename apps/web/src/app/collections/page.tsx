import { fetchContent } from "@/lib/api";
import Link from "next/link";

interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  featured: boolean;
  _count: { products: number };
}

export const metadata = {
  title: "Collections — Women's Formal Wear Collections | Varkaya",
  description: "Explore curated collections of women's formal wear. Office essentials, power dressing, boardroom classics, luxury evening wear & more. Shop tailored pant suits, blazers & professional outfits.",
  keywords: ["formal wear collections", "office wear collections", "women suit collections Pakistan", "power dressing collection"],
};

export default async function CollectionsPage() {
  let collections: Collection[] = [];
  try {
    collections = await fetchContent<Collection[]>("/collections");
  } catch {}

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-12">
      <div className="text-center mb-8 sm:mb-12">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">
          Curated for you
        </div>
        <h1 className="font-heading text-2xl sm:text-5xl font-light">Our Collections</h1>
        <p className="text-sm text-varkaya-text-light mt-3 max-w-md mx-auto">
          Handpicked ensembles from Pakistan&apos;s most talented student designers
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6">
        {collections.map((col) => (
          <Link
            key={col.id}
            href={`/collections/${col.slug}`}
            className="group relative overflow-hidden"
          >
            <div className="aspect-[4/5] bg-gray-100 overflow-hidden">
              {col.imageUrl ? (
                <img
                  src={col.imageUrl}
                  alt={col.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-varkaya-primary/10 to-varkaya-dark/5 flex items-center justify-center">
                  <span className="font-heading text-3xl text-varkaya-primary/30">
                    {col.name[0]}
                  </span>
                </div>
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex flex-col justify-end p-3 sm:p-6">
              <h2 className="font-heading text-lg sm:text-2xl text-white font-light">
                {col.name}
              </h2>
              {col.description && (
                <p className="text-sm text-white/70 mt-1 line-clamp-2">
                  {col.description}
                </p>
              )}
              <div className="text-xs text-white/50 mt-2">
                {col._count.products} {col._count.products === 1 ? "piece" : "pieces"}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {collections.length === 0 && (
        <div className="text-center py-20 text-varkaya-text-light text-sm">
          No collections available yet.
        </div>
      )}
    </div>
  );
}
