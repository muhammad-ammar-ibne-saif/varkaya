import Link from "next/link";

/** First, last and the pages around the current one, so 60 pages do not become 60 buttons. */
export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((p) => p >= 1 && p <= pages);
  const box = "min-w-10 h-10 px-3 flex items-center justify-center text-sm border";

  return (
    <nav aria-label="Pages" className="flex justify-center items-center gap-2 mt-10 flex-wrap">
      {page > 1 && <Link href={href(page - 1)} rel="prev" className={`${box} border-varkaya-primary/20 hover:border-varkaya-primary`}>Previous</Link>}
      {shown.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && p - shown[i - 1] > 1 && <span className="text-varkaya-text-light">…</span>}
          <Link href={href(p)} aria-current={p === page ? "page" : undefined} className={`${box} ${p === page ? "bg-varkaya-primary border-varkaya-primary text-white" : "border-varkaya-primary/20 hover:border-varkaya-primary"}`}>{p}</Link>
        </span>
      ))}
      {page < pages && <Link href={href(page + 1)} rel="next" className={`${box} border-varkaya-primary/20 hover:border-varkaya-primary`}>Next</Link>}
    </nav>
  );
}
