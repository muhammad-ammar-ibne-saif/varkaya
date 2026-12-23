import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { fetchContent } from "@/lib/api";
import { jsonLd } from "@/lib/format";

interface FaqCategory { id: string; name: string; items: { id: string; question: string; answer: string }[] }

export const metadata: Metadata = { title: "Frequently asked questions", description: "Answers about orders, delivery, sizing, custom tailoring, returns and payment." };

export default async function FaqsPage() {
  const categories = (await fetchContent<FaqCategory[]>("/faqs")).filter((c) => c.items.length > 0);
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: categories.flatMap((c) => c.items).map((i) => ({ "@type": "Question", name: i.question, acceptedAnswer: { "@type": "Answer", text: i.answer } })),
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      {categories.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />}
      <PageHeader title="Frequently asked questions" />
      <div className="space-y-10">
        {categories.map((c) => (
          <section key={c.id}>
            <h2 className="font-heading text-2xl text-varkaya-primary mb-3">{c.name}</h2>
            <div className="border-t border-varkaya-primary/10">
              {c.items.map((i) => (
                <details key={i.id} className="border-b border-varkaya-primary/10 group">
                  <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none text-sm font-medium hover:text-varkaya-primary">{i.question}<ChevronDown size={16} className="flex-shrink-0 group-open:rotate-180 transition-transform" /></summary>
                  <p className="pb-4 text-sm text-varkaya-text leading-relaxed whitespace-pre-line">{i.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="text-center text-sm text-varkaya-text-light mt-12">Did not find your answer? <Link href="/contact" className="text-varkaya-primary underline">Contact us</Link></p>
    </div>
  );
}
