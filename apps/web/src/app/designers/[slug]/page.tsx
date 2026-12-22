import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { DesignerAvatar } from "@/components/designer-avatar";
import { ProductGrid } from "@/components/product-grid";
import { fetchContent, orNull } from "@/lib/api";
import type { Designer, ProductSummary } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

const getDesigner = cache((slug: string) => orNull(fetchContent<Designer & { products: ProductSummary[] }>(`/designers/${slug}`)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const designer = await getDesigner((await params).slug);
  if (!designer) return { title: "Designer not found", robots: { index: false } };
  return { title: designer.name, description: designer.bio?.slice(0, 160) || `Designs by ${designer.name}.` };
}

export default async function DesignerPage({ params }: Props) {
  const designer = await getDesigner((await params).slug);
  if (!designer) notFound();
  const facts = [designer.university, designer.graduationYear && `Class of ${designer.graduationYear}`].filter(Boolean).join(", ");
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-10 mb-12 text-center sm:text-left">
        <DesignerAvatar designer={designer} className="w-36 h-36 flex-shrink-0" />
        <div className="sm:pt-2">
          <h1 className="font-heading text-4xl font-light mb-1">{designer.name}</h1>
          {facts && <p className="text-sm text-varkaya-text-light">{facts}</p>}
          {designer.specialties && <p className="text-sm text-varkaya-primary mt-1">{designer.specialties}</p>}
          {designer.bio && <p className="text-sm text-varkaya-text leading-relaxed max-w-xl mt-4 whitespace-pre-line">{designer.bio}</p>}
        </div>
      </div>
      <h2 className="font-heading text-2xl mb-6">Designs</h2>
      {designer.products.length > 0 ? <ProductGrid products={designer.products} /> : <p className="py-10 text-sm text-varkaya-text-light">No designs published yet.</p>}
    </div>
  );
}
