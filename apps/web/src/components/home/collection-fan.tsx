"use client";

import Link from "next/link";
import { useState } from "react";
import { Steps } from "@/components/round-button";
import { Giant } from "@/components/stage";
import { imageUrl } from "@/lib/format";
import { isCutout } from "@/lib/standard-clothes";

export interface FanCard { title: string; image: string; href: string; block: string }

/** Collections as a fan of cards. A card at the side comes to the middle first, and opens from there. */
export function CollectionFan({ title, cards }: { title: string; cards: FanCard[] }) {
  const [at, setAt] = useState(0);
  const count = cards.length;

  return (
    <section aria-label={title} className="overflow-hidden pt-14 lg:pt-24 pb-12 lg:pb-16">
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12"><Giant as="h2" max={150}>{title}</Giant></div>
      <ul className="relative h-[390px] sm:h-[480px] lg:h-[570px] mt-8 lg:mt-12">
        {cards.map((card, i) => {
          let away = (i - at + count) % count;
          if (away > count / 2) away -= count;
          const far = Math.abs(away);
          return (
            <li
              key={card.title} aria-hidden={far > 2} className="absolute left-1/2 top-0 w-[236px] sm:w-[300px] lg:w-[360px] -ml-[118px] sm:-ml-[150px] lg:-ml-[180px] transition-all duration-700 ease-[cubic-bezier(.3,.7,.1,1)]"
              style={{ transform: `translate(${away * 110}%, ${far * far * 18}px) rotate(${away * 5}deg) scale(${1 - far * 0.07})`, opacity: [1, 0.92, 0.5][far] ?? 0, filter: far > 1 ? "blur(3px)" : undefined, zIndex: 5 - far, pointerEvents: far > 2 ? "none" : undefined }}
            >
              <Link href={card.href} tabIndex={far ? -1 : 0} onClick={(e) => { if (far) { e.preventDefault(); setAt(i); } }} className="block text-center text-xl lg:text-[1.65rem] font-medium tracking-[-0.02em]">
                <span className="relative block h-[320px] sm:h-[400px] lg:h-[480px] mb-3.5 overflow-hidden shadow-[0_30px_50px_rgba(23,24,26,.18)]" style={{ background: card.block }}>
                  <img src={imageUrl(card.image, 800)} alt="" loading="lazy" draggable={false} className={`absolute inset-0 w-full h-full ${isCutout(card.image) ? "object-cover object-top pt-[6%]" : "object-cover"}`} />
                </span>
                {card.title}
              </Link>
            </li>
          );
        })}
      </ul>
      <Steps name="collection" onStep={(by) => setAt((at + by + count) % count)} className="justify-center" />
    </section>
  );
}
