import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HelpLinks } from "@/components/content-page";
import { Band } from "@/components/stage";
import { fetchContent } from "@/lib/api";
import { jsonLd } from "@/lib/format";
import { BLOCKS } from "@/lib/standard-clothes";

interface FaqCategory { id: string; name: string; items: { id: string; question: string; answer: string }[] }

export const metadata: Metadata = { title: "Questions", description: "Answers about orders, delivery, sizing, custom tailoring, returns and payment." };

export default async function FaqsPage() {
  const categories = (await fetchContent<FaqCategory[]>("/faqs")).filter((c) => c.items.length > 0);
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: categories.flatMap((c) => c.items).map((i) => ({ "@type": "Question", name: i.question, acceptedAnswer: { "@type": "Answer", text: i.answer } })),
  };

  return (
    <>
      {categories.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />}
      <Band title="Good to know" from={BLOCKS.sky} max={250} />
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-7 lg:py-20 lg:grid lg:grid-cols-[260px_minmax(0,900px)] lg:gap-20">
        <div><HelpLinks current="faqs" /></div>
        <div className="mt-8 lg:mt-0 space-y-14">
          {categories.map((c) => (
            <section key={c.id}>
              <h2 className="display mb-5">{c.name}</h2>
              <div className="border-t border-varkaya-dark">
                {c.items.map((i) => (
                  <details key={i.id} className="border-b border-varkaya-dark/25 group">
                    <summary className="flex items-center justify-between gap-4 min-h-[68px] py-3 cursor-pointer list-none text-xl lg:text-2xl font-medium leading-snug tracking-[-0.02em]">{i.question}<Plus size={24} strokeWidth={1.5} className="flex-shrink-0 group-open:rotate-45 transition-transform" /></summary>
                    <p className="pb-6 max-w-[38em] text-lg leading-relaxed whitespace-pre-line">{i.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
          <p className="text-xl">Did not find your answer? <Link href="/contact" className="underline underline-offset-4">Ask us</Link></p>
        </div>
      </div>
    </>
  );
}
