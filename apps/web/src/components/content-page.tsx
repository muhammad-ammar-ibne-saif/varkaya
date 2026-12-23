import type { Metadata } from "next";
import { fetchContent } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { PageHeader } from "./page-header";
import { RichText } from "./rich-text";

interface Page { title: string; content: string; lastUpdated: string | null }

export const getPage = (slug: string) => fetchContent<Page>(`/pages/${slug}`);

export async function contentMetadata(slug: string): Promise<Metadata> {
  const { title, content } = await getPage(slug);
  const plain = content.replace(/<[^>]*>/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[#*]/g, "").replace(/\s+/g, " ").trim();
  return { title, description: plain.slice(0, 157) + (plain.length > 157 ? "…" : "") };
}

/** A page whose title and text are edited in the admin panel under Pages. */
export async function ContentPage({ slug, showDate = true }: { slug: string; showDate?: boolean }) {
  const page = await getPage(slug);
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <PageHeader title={page.title} subtitle={showDate && page.lastUpdated ? `Last updated ${formatDate(page.lastUpdated)}` : undefined} />
      <RichText>{page.content}</RichText>
    </div>
  );
}
