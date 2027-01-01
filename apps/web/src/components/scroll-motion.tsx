"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Moves everything marked with data-move at its own speed while its section is on the screen,
 * and lets the sun set in a section marked with data-sunset. One listener serves the whole page.
 */
export function ScrollMotion() {
  const path = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;

    function move() {
      frame = 0;
      const height = window.innerHeight;
      for (const el of document.querySelectorAll<HTMLElement>("[data-move]")) {
        const box = (el.closest("section") ?? el.parentElement!).getBoundingClientRect();
        if (box.bottom < -200 || box.top > height + 200) continue;
        // What is on the first screen starts where it was drawn.
        const way = el.hasAttribute("data-first") ? Math.min(0, box.top) : box.top + box.height / 2 - height / 2;
        el.style.translate = `0 ${(way * Number(el.dataset.move)).toFixed(1)}px`;
      }
      const sunset = document.querySelector<HTMLElement>("[data-sunset]");
      if (sunset) {
        const time = Math.max(0, Math.min(1, (height * 0.5 - sunset.getBoundingClientRect().top) / (height * 0.8)));
        sunset.style.setProperty("--t", time.toFixed(3));
        sunset.style.setProperty("--gold", Math.min(1, time * 2.2).toFixed(3));
        sunset.style.setProperty("--dusk", Math.max(0, time * 2.2 - 1.1).toFixed(3));
      }
    }
    const onScroll = () => { frame ||= requestAnimationFrame(move); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [path]);

  return null;
}
