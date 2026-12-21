import { fetchContent } from "@/lib/api";
import Link from "next/link";

interface Designer {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  university: string | null;
  imageUrl: string | null;
  _count: { products: number };
}

export const metadata = {
  title: "Pakistani Fashion Designers — Women's Formal Wear Designers",
  description: "Meet Varkaya's designers creating luxury women's formal wear in Pakistan. Emerging talent from top fashion schools designing tailored pant suits, blazers & professional outfits.",
  keywords: ["Pakistani fashion designers", "women formal wear designers", "emerging designers Pakistan", "luxury fashion designers Lahore"],
};

export default async function DesignersPage() {
  let designers: Designer[] = [];
  try {
    designers = await fetchContent<Designer[]>("/designers");
  } catch {}

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-12">
      <div className="text-center mb-8 sm:mb-12">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-green mb-2">
          Empowering talent
        </div>
        <h1 className="font-heading text-2xl sm:text-5xl font-light">Our Designers</h1>
        <p className="text-sm text-varkaya-text-light mt-3 max-w-lg mx-auto px-4">
          Meet the student designers behind Varkaya&apos;s collections.
          Each piece is crafted by emerging talent from Pakistan&apos;s top design schools.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-8">
        {designers.map((designer) => (
          <Link
            key={designer.id}
            href={`/designers/${designer.slug}`}
            className="group text-center"
          >
            <div className="w-28 h-28 sm:w-48 sm:h-48 mx-auto mb-3 sm:mb-5 rounded-full overflow-hidden bg-gray-100">
              {designer.imageUrl ? (
                <img
                  src={designer.imageUrl}
                  alt={designer.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-varkaya-primary/20 to-varkaya-gold/20 flex items-center justify-center">
                  <span className="font-heading text-4xl text-varkaya-primary/40">
                    {designer.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </span>
                </div>
              )}
            </div>
            <h2 className="font-heading text-xl font-light group-hover:text-varkaya-primary transition-colors">
              {designer.name}
            </h2>
            {designer.university && (
              <div className="text-xs text-varkaya-text-light mt-1">
                {designer.university}
              </div>
            )}
            <div className="text-xs text-varkaya-primary mt-2">
              {designer._count.products}{" "}
              {designer._count.products === 1 ? "design" : "designs"}
            </div>
            {designer.bio && (
              <p className="text-sm text-varkaya-text-light mt-3 line-clamp-2 max-w-xs mx-auto">
                {designer.bio}
              </p>
            )}
          </Link>
        ))}
      </div>

      {designers.length === 0 && (
        <div className="text-center py-20 text-varkaya-text-light text-sm">
          No designers featured yet.
        </div>
      )}
    </div>
  );
}
