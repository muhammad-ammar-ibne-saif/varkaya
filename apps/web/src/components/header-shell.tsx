"use client";

import { ReactNode, useEffect, useState } from "react";

/** The sticky header. It says whether the page is at the top, so a picture may show behind it there. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [top, setTop] = useState(true);

  useEffect(() => {
    const onScroll = () => setTop(window.scrollY < 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <header data-header={top ? "top" : "scrolled"} className="sticky top-0 z-50 h-[var(--header-h)] border-b border-varkaya-dark/10 bg-varkaya-cream text-varkaya-dark transition-colors duration-300">{children}</header>;
}
