"use client";

import Link from "next/link";
import { useState } from "react";
import { Beam } from "@/components/stage";
import { Steps } from "@/components/round-button";
import { Turning } from "@/components/turning";
import { formatPrice } from "@/lib/format";
import { isDark } from "@/lib/standard-clothes";
import styles from "./hero-outfits.module.css";

export interface HeroSlide { title: string; total: number; left: string; right: string; /** Seven pictures from side to side, or one. */ strip?: string; image?: string }

/** The opening of the shop: an outfit between two blocks of colour, with the title behind and in front of it. */
export function HeroOutfits({ slides, title, subtitle, button }: { slides: HeroSlide[]; title: string; subtitle: string; button: string }) {
  const [at, setAt] = useState(0);
  const [frame, setFrame] = useState(2);
  const [first, ...rest] = title.split(" ");
  const slide = slides[at];
  const ink = isDark(slide.right) ? "#fff" : "#17181A";

  function turn(e: React.MouseEvent<HTMLElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    setFrame(Math.max(0, Math.min(6, Math.round((1 - (e.clientX - box.left) / box.width) * 6))));
  }

  return (
    <section data-under-header="dark" aria-label={title} onMouseMove={turn} className={styles.hero}>
      {slides.map((s, i) => (
        <div key={i} aria-hidden="true" className={`absolute inset-0 transition-opacity duration-1000 ${i === at ? "opacity-100" : "opacity-0"}`} style={{ background: s.left }}>
          <div className={`${styles.block} ${i === at ? styles.here : ""}`} style={{ background: s.right }} />
        </div>
      ))}
      <Beam opacity={0.42} left="14%" speed={0.1} />
      <div aria-hidden="true" className={styles.shade} />

      <h1>
        <span data-move="0.42" data-first className={`giant ${styles.behind}`}>{first}</span>{" "}
        <span data-move="0.14" data-first className={`giant ${styles.front}`} style={{ color: ink }}>{rest.join(" ")}</span>
      </h1>

      <div data-move="0.12" data-first className={styles.figure}>
        {slides.map((s, i) => {
          const look = `${styles.look} ${i === at ? styles.here : ""}`;
          return s.strip ? <Turning key={i} strip={s.strip} frames={7} frame={frame} label={i === at ? s.title : undefined} className={look} />
            : <img key={i} src={s.image} alt={i === at ? s.title : ""} className={`${look} object-contain object-top`} />;
        })}
      </div>

      <div className={styles.words}>
        <p className="hidden lg:block text-xl leading-snug mb-6">{subtitle}</p>
        {slides.length > 1 && <Steps name="outfit" onStep={(by) => setAt((at + by + slides.length) % slides.length)} />}
      </div>
      <div className={styles.buy} style={{ "--ink": ink } as React.CSSProperties}>
        <p aria-live="polite" className="text-[17px] lg:text-lg font-medium lg:font-normal mb-3.5 pr-32 lg:pr-0">{slide.title}</p>
        <Link href="#outfits" className="flex items-center justify-between min-h-16 px-6 bg-varkaya-primary lg:bg-varkaya-dark text-white text-lg font-medium hover:opacity-90"><span>{button}</span><span className="tabular-nums">{formatPrice(slide.total)}</span></Link>
        <Link href="/size-guide" className="hidden lg:flex items-center justify-center min-h-[52px] mt-2.5 border border-current text-[17px] font-medium hover:bg-black/5">Get my size</Link>
      </div>
    </section>
  );
}
