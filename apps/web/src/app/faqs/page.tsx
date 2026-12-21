import { fetchContent } from "@/lib/api";

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  order: number;
}

interface FaqCategory {
  id: string;
  name: string;
  icon: string | null;
  order: number;
  items: FaqEntry[];
}

export const metadata = {
  title: "FAQs — Frequently Asked Questions | Varkaya Formal Wear",
  description: "Find answers to common questions about Varkaya's women's formal wear, custom sizing, AI virtual try-on, shipping, returns, payment methods (COD, JazzCash, EasyPaisa) and more.",
  keywords: ["Varkaya FAQ", "formal wear questions", "custom sizing FAQ", "COD Pakistan", "shipping Pakistan"],
};

export default async function FaqsPage() {
  let categories: FaqCategory[] = [];
  try {
    categories = await fetchContent<FaqCategory[]>("/faqs");
  } catch {}

  const allFaqs = categories.flatMap((cat) => cat.items);
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: allFaqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <div className="max-w-3xl mx-auto px-8 py-12">
      {allFaqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />}
      <div className="text-center mb-12">
        <h1 className="font-heading text-4xl font-light">
          Frequently asked questions
        </h1>
        <p className="text-sm text-varkaya-text-light mt-3">
          Everything you need to know about shopping with Varkaya
        </p>
      </div>

      <div className="space-y-10">
        {categories.map((cat) => (
          <div key={cat.id}>
            <h2 className="text-xs font-medium tracking-wider uppercase text-varkaya-primary mb-4">
              {cat.name}
            </h2>
            <div className="space-y-0 border-t border-varkaya-primary/6">
              {cat.items.map((item) => (
                <details
                  key={item.id}
                  className="border-b border-varkaya-primary/6 group"
                >
                  <summary className="flex items-center justify-between py-4 cursor-pointer list-none text-sm font-medium hover:text-varkaya-primary transition-colors">
                    {item.question}
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      className="flex-shrink-0 ml-4 group-open:rotate-180 transition-transform"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </summary>
                  <p className="pb-4 text-sm text-varkaya-text-light leading-relaxed">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>

      {categories.length === 0 && (
        <div className="text-center py-20 text-varkaya-text-light text-sm">
          No FAQs available yet.
        </div>
      )}
    </div>
  );
}
