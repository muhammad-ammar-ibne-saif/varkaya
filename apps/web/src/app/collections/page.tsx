import type { Metadata } from "next";
import Link from "next/link";
import { Garment, GarmentArt } from "@/components/garment-art";
import { PageHeader } from "@/components/page-header";
import { getCollections, shownCollections } from "@/lib/catalog";
import { imageUrl } from "@/lib/format";

export const metadata: Metadata = { title: "Collections", description: "Seasonal edits and complete outfits, put together by Varkaya." };

const ART: Garment[] = ["architectural", "polo", "blouse", "blazer", "wide", "skirt"];
const TONES = ["bg-[#C9CCCB]", "bg-[#E1E3E0]", "bg-[#D3D6D3]", "bg-[#E9EBE8]"];

export default async function CollectionsPage() {
  const collections = shownCollections(await getCollections());
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-20">
      <PageHeader title="Collections" subtitle="Edits for the season, the week and the occasion." />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
        {collections.map((c, i) => (
          <Link key={c.id} href={`/collections/${c.slug}`} className="group block">
            <div className={`aspect-[4/5] overflow-hidden flex items-center justify-center text-varkaya-dark/75 ${TONES[i % TONES.length]}`}>
              {c.imageUrl ? <img src={imageUrl(c.imageUrl, 900)} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" /> : <GarmentArt name={ART[i % ART.length]} className="h-3/5" />}
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-normal mt-5 group-hover:underline underline-offset-4 decoration-1">{c.name}</h2>
            {c.description && <p className="text-sm text-varkaya-text-light mt-1">{c.description}</p>}
            {c._count.products === 0 && <p className="text-xs text-varkaya-text-light mt-2">Coming soon</p>}
          </Link>
        ))}
      </div>
      {collections.length === 0 && <p className="text-center py-16 text-sm text-varkaya-text-light">There are no collections yet. <Link href="/products" className="underline">See all products</Link></p>}
    </div>
  );
}
