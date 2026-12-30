"use client";

import Link from "next/link";
import { useState } from "react";

export interface Shade { name: string; image: string; swatch: string }

/** One piece in all its colours. A new colour runs down over the one before it. */
export function ColourStudio({ title, shades, price, href, linkText, wall }: { title: string; shades: Shade[]; price: string; href: string; linkText: string; wall: string }) {
  const [{ at, before }, setAt] = useState({ at: Math.min(1, shades.length - 1), before: -1 });

  return (
    <section aria-label={`${title}, colours`} className="relative overflow-hidden bg-[#E1E3E0]">
      <img src={wall} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-75" />
      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-10 lg:py-[72px] lg:min-h-[880px] grid lg:grid-cols-2 lg:grid-rows-[1fr_auto] gap-x-8">
        <h2 className="font-heading text-[2.6rem] sm:text-7xl lg:text-[6.5rem] leading-[0.95] tracking-[-0.04em] max-w-[5em]">{title}</h2>
        <div className="relative lg:row-span-2 aspect-[320/454] w-[min(84vw,360px)] lg:w-[min(38vw,520px)] mx-auto my-6 lg:my-0 self-center drop-shadow-[26px_28px_22px_rgba(23,24,26,0.28)]">
          {shades.map((s, i) => (
            <img key={s.name} src={s.image} alt={i === at ? `${title}, ${s.name.toLowerCase()}` : ""} loading="lazy" width={320} height={454}
              className={`absolute inset-0 w-full h-full ${i === at ? "z-[3]" : i === before ? "z-[2]" : "invisible"} ${i === at && before >= 0 ? "animate-pour" : ""}`} />
          ))}
        </div>
        <div>
          <p aria-live="polite" className="text-lg lg:text-xl">{shades[at].name}, {price}</p>
          <div role="group" aria-label="Colour" className="flex flex-wrap gap-4 my-5 ml-1">
            {shades.map((s, i) => (
              <button key={s.name} onClick={() => { if (i !== at) setAt({ at: i, before: at }); }} aria-label={s.name} aria-pressed={i === at} title={s.name} style={{ background: s.swatch }}
                className={`w-11 h-11 rounded-full transition-shadow ${i === at ? "shadow-[0_0_0_4px_#E4E6E3,0_0_0_5px_#17181A]" : "shadow-[0_0_0_1px_#868B88]"}`} />
            ))}
          </div>
          <Link href={href} className="btn-dark">{linkText}</Link>
        </div>
      </div>
    </section>
  );
}
