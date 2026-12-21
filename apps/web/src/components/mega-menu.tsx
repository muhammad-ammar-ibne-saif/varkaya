"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

const categories = [
  {
    title: "Women's Formal",
    items: [
      { label: "All Women's Formal", href: "/products?category=women" },
      { label: "Pant Suits", href: "/products?category=pant-suits" },
      { label: "Blazers & Jackets", href: "/products?category=blazers" },
      { label: "Formal Kurta", href: "/products?category=formal-kurta" },
      { label: "Office Wear", href: "/products?category=office-wear" },
    ],
  },
  {
    title: "By Occasion",
    items: [
      { label: "Office & Corporate", href: "/products?occasion=office" },
      { label: "Presentations", href: "/products?occasion=presentation" },
      { label: "Meetings", href: "/products?occasion=meeting" },
      { label: "Conferences", href: "/products?occasion=conference" },
      { label: "Formal Events", href: "/products?occasion=formal" },
    ],
  },
  {
    title: "Accessories",
    items: [
      { label: "All Accessories", href: "/products?category=accessories" },
      { label: "Ties & Scarves", href: "/products?category=ties" },
      { label: "Jewelry", href: "/products?category=jewelry" },
      { label: "Bags", href: "/products?category=bags" },
    ],
  },
  {
    title: "Discover",
    items: [
      { label: "New Arrivals", href: "/products?sort=newest" },
      { label: "Best Sellers", href: "/products?sort=popular" },
      { label: "Collections", href: "/collections" },
      { label: "Our Designers", href: "/designers" },
      { label: "Size Guide", href: "/size-guide" },
    ],
  },
];

export function MegaMenu({ label, href }: { label: string; href: string }) {
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const handleLeave = () => {
    timeoutRef.current = setTimeout(() => setOpen(false), 200);
  };

  useEffect(() => {
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, []);

  const isShop = label.toLowerCase() === "shop" || href === "/products";

  if (!isShop) {
    return (
      <Link href={href} className="text-xs tracking-wider uppercase hover:opacity-70 transition-opacity" style={{ color: "var(--nav-text)" }}>
        {label}
      </Link>
    );
  }

  return (
    <div ref={containerRef} className="relative" onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      <Link href={href} className="text-xs tracking-wider uppercase hover:opacity-70 transition-opacity" style={{ color: "var(--nav-text)" }}>
        {label}
        <svg className="inline-block ml-1 w-3 h-3 -mt-px" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 5l3 3 3-3"/></svg>
      </Link>

      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full pt-4 z-[60]">
          <div className="bg-white shadow-2xl border border-black/5 rounded-lg p-6 min-w-[640px]">
            <div className="grid grid-cols-4 gap-8">
              {categories.map((cat) => (
                <div key={cat.title}>
                  <div className="text-[10px] tracking-[0.15em] uppercase font-semibold text-varkaya-primary mb-3">{cat.title}</div>
                  <ul className="space-y-2">
                    {cat.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className="text-xs text-gray-600 hover:text-varkaya-primary transition-colors"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-black/5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                AI Try-On available on select products
              </div>
              <Link href="/products" onClick={() => setOpen(false)} className="text-xs text-varkaya-primary font-medium hover:underline">
                View All Products &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
