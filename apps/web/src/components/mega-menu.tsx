"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface MenuGroup {
  title: string;
  href?: string;
  items: { label: string; href: string }[];
}

/** A header link. When it has groups, they open on hover, on click of the arrow, or by keyboard. */
export function MegaMenu({ label, href, groups }: { label: string; href: string; groups: MenuGroup[] }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const link = <Link href={href} onClick={() => setOpen(false)} className="text-xs tracking-[0.12em] uppercase text-varkaya-dark hover:opacity-60 transition-opacity whitespace-nowrap">{label}</Link>;
  if (groups.length === 0) return link;

  return (
    <div
      ref={container}
      className="relative flex items-center gap-0.5"
      onMouseEnter={() => { clearTimeout(timer.current); setOpen(true); }}
      onMouseLeave={() => { timer.current = setTimeout(() => setOpen(false), 200); }}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
      onBlur={(e) => { if (!container.current?.contains(e.relatedTarget)) setOpen(false); }}
    >
      {link}
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${label} menu`} className="p-1 text-varkaya-text"><ChevronDown size={13} /></button>
      {open && (
        <div className="absolute left-0 top-full pt-4 z-[60]">
          <div className="bg-varkaya-cream shadow-xl border border-black/10 p-8 flex gap-12">
            {groups.map((group) => (
              <div key={group.title} className="min-w-[130px]">
                {group.title && <div className="text-xs tracking-[0.12em] uppercase text-varkaya-dark font-medium mb-3">{group.href ? <Link href={group.href} onClick={() => setOpen(false)} className="hover:underline underline-offset-4">{group.title}</Link> : group.title}</div>}
                <ul className="space-y-2.5">
                  {group.items.map((item) => (
                    <li key={item.label + item.href}>
                      <Link href={item.href} onClick={() => setOpen(false)} className="text-sm text-varkaya-text hover:text-varkaya-primary transition-colors whitespace-nowrap">{item.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
