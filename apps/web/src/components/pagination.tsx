import Link from "next/link";

/** First, last and the pages around the current one, so 60 pages do not become 60 buttons. */
export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((p) => p >= 1 && p <= pages);
  const box = "min-w-12 h-12 px-3.5 flex items-center justify-center border";

  return (
    <nav aria-label="Pages" className="flex justify-center items-center gap-2 mt-10 flex-wrap">
      {page > 1 && <Link href={href(page - 1)} rel="prev" className={`${box} border-varkaya-dark/30 hover:border-varkaya-dark`}>Previous</Link>}
      {shown.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && p - shown[i - 1] > 1 && <span className="text-varkaya-text-light">…</span>}
          <Link href={href(p)} aria-current={p === page ? "page" : undefined} className={`${box} ${p === page ? "bg-varkaya-dark border-varkaya-dark text-white" : "border-varkaya-dark/30 hover:border-varkaya-dark"}`}>{p}</Link>
        </span>
      ))}
      {page < pages && <Link href={href(page + 1)} rel="next" className={`${box} border-varkaya-dark/30 hover:border-varkaya-dark`}>Next</Link>}
    </nav>
  );
}
