import type { Metadata } from "next";
import Link from "next/link";
import { DesignerAvatar } from "@/components/designer-avatar";
import { PageHeader } from "@/components/page-header";
import { fetchContent } from "@/lib/api";
import type { Designer } from "@/lib/types";

export const metadata: Metadata = { title: "Our designers", description: "Meet the emerging Pakistani fashion designers behind our collections." };

export default async function DesignersPage() {
  const designers = await fetchContent<Designer[]>("/designers");
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <PageHeader title="Our designers" subtitle="Meet the emerging designers behind our collections." />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-12">
        {designers.map((d) => (
          <Link key={d.id} href={`/designers/${d.slug}`} className="group text-center">
            <DesignerAvatar designer={d} className="w-28 h-28 sm:w-44 sm:h-44 mx-auto mb-4" />
            <h2 className="font-heading text-xl sm:text-2xl group-hover:text-varkaya-primary transition-colors">{d.name}</h2>
            {d.university && <p className="text-xs text-varkaya-text-light mt-1">{d.university}</p>}
            {d.bio && <p className="hidden sm:block text-sm text-varkaya-text-light mt-3 line-clamp-2 max-w-xs mx-auto">{d.bio}</p>}
            <p className="text-xs text-varkaya-primary mt-2">{d._count.products} {d._count.products === 1 ? "design" : "designs"}</p>
          </Link>
        ))}
      </div>
      {designers.length === 0 && <p className="text-center py-16 text-sm text-varkaya-text-light">Designer profiles are coming soon.</p>}
    </div>
  );
}
