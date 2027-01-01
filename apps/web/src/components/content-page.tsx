import type { Metadata } from "next";
import Link from "next/link";
import { fetchContent } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { BLOCKS } from "@/lib/standard-clothes";
import { RichText } from "./rich-text";
import { Band } from "./stage";

interface Page { title: string; content: string; lastUpdated: string | null }

/** The help pages, listed beside each of them. */
const HELP = [
  { slug: "shipping", label: "Delivery" }, { slug: "refund", label: "Returns" }, { slug: "custom-order-policy", label: "Custom orders" }, { slug: "privacy", label: "Privacy" }, { slug: "terms", label: "Terms" },
];

export const getPage = (slug: string) => fetchContent<Page>(`/pages/${slug}`);

export async function contentMetadata(slug: string): Promise<Metadata> {
  const { title, content } = await getPage(slug);
  const plain = content.replace(/<[^>]*>/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[#*]/g, "").replace(/\s+/g, " ").trim();
  return { title, description: plain.slice(0, 157) + (plain.length > 157 ? "…" : "") };
}

export function HelpLinks({ current }: { current: string }) {
  const item = (on: boolean) => `flex-none inline-flex items-center min-h-11 text-lg ${on ? "font-medium underline underline-offset-[6px] decoration-2" : "hover:underline underline-offset-[6px]"}`;
  return (
    <nav aria-label="Help" className="flex lg:flex-col gap-x-6 overflow-x-auto [scrollbar-width:none] -mx-5 px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0 lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
      <Link href="/faqs" aria-current={current === "faqs" ? "page" : undefined} className={item(current === "faqs")}>Questions</Link>
      {HELP.map((h) => <Link key={h.slug} href={`/${h.slug}`} aria-current={current === h.slug ? "page" : undefined} className={item(current === h.slug)}>{h.label}</Link>)}
      <Link href="/contact" className={item(false)}>Contact us</Link>
    </nav>
  );
}

/** A page whose title and text are edited in the admin panel under Pages. */
export async function ContentPage({ slug, showDate = true }: { slug: string; showDate?: boolean }) {
  const page = await getPage(slug);
  const short = HELP.find((h) => h.slug === slug)?.label ?? page.title;
  return (
    <>
      <Band title={short} from={BLOCKS.stone} max={260} />
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-7 lg:py-20 lg:grid lg:grid-cols-[260px_minmax(0,760px)] lg:gap-20">
        <div><HelpLinks current={slug} /></div>
        <article className="mt-8 lg:mt-0">
          <h2 className="display">{page.title}</h2>
          {showDate && page.lastUpdated && <p className="mt-3 text-varkaya-text-light">Last updated {formatDate(page.lastUpdated)}</p>}
          <div className="mt-7"><RichText>{page.content}</RichText></div>
        </article>
      </div>
    </>
  );
}
