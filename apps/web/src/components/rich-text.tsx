import Link from "next/link";
import { Fragment, ReactNode } from "react";
import { safeHref } from "@/lib/format";

/** Turns the simple HTML that older pages may contain into the text format below. Other tags are dropped. */
function fromHtml(source: string): string {
  if (!/<\/?[a-z][^>]*>/i.test(source)) return source;
  return source
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<h[1-6][^>]*>/gi, "\n\n## ")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|section|ul|ol|h[1-6])[^>]*>/gi, "\n\n")
    .replace(/<\/?(strong|b)>/gi, "**")
    .replace(/<a\s[^>]*?href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

/** **bold** and [text](link) */
function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) return <Link key={i} href={safeHref(link[2])} className="text-varkaya-primary hover:underline">{link[1]}</Link>;
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={i} className="font-semibold text-varkaya-dark">{bold[1]}</strong>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

const BULLET = /^\s*[-*•]\s+/;
const NUMBER = /^\s*\d+[.)]\s+/;

/**
 * Shows text written in the admin panel. A blank line starts a paragraph, "## " a heading,
 * "- " or "1. " a list. It only ever creates React elements, so stored text cannot run scripts.
 */
export function RichText({ children }: { children: string }) {
  const lines = fromHtml(children).replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];

  for (let i = 0; i < lines.length; ) {
    const start = i;
    const take = (matches: (line: string) => boolean) => {
      while (i < lines.length && matches(lines[i])) i++;
      return lines.slice(start, i);
    };

    if (!lines[i].trim()) {
      i++;
    } else if (/^#{1,6}\s/.test(lines[i])) {
      blocks.push(<h2 key={start} className="font-heading text-xl sm:text-2xl text-varkaya-dark pt-5 first:pt-0">{inline(lines[i++].replace(/^#+\s+/, ""))}</h2>);
    } else if (BULLET.test(lines[i])) {
      blocks.push(<ul key={start} className="list-disc pl-5 space-y-2">{take((l) => BULLET.test(l)).map((l, j) => <li key={j}>{inline(l.replace(BULLET, ""))}</li>)}</ul>);
    } else if (NUMBER.test(lines[i])) {
      blocks.push(<ol key={start} className="list-decimal pl-5 space-y-2">{take((l) => NUMBER.test(l)).map((l, j) => <li key={j}>{inline(l.replace(NUMBER, ""))}</li>)}</ol>);
    } else {
      const text = take((l) => !!l.trim() && !/^#{1,6}\s/.test(l) && !BULLET.test(l) && !NUMBER.test(l));
      blocks.push(<p key={start} className="whitespace-pre-line">{inline(text.join("\n"))}</p>);
    }
  }
  return <div className="space-y-4 text-sm sm:text-base text-varkaya-text leading-relaxed">{blocks}</div>;
}
