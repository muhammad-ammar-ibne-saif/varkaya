"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StepsAround } from "@/components/round-button";
import { Giant } from "@/components/stage";
import { Turning } from "@/components/turning";
import { formatPrice, imageUrl } from "@/lib/format";
import styles from "./clothes-rail.module.css";

export interface RailItem { name: string; price: number; href: string; /** Seven pictures from the side to the front, or one cut-out. */ strip?: string; image?: string; long?: boolean }

/** Clothes on a rail, seen from the side. The one that is chosen turns to face the visitor. */
export function ClothesRail({ title, items, background, max = 150 }: { title: string; items: RailItem[]; background?: string; max?: number }) {
  const middle = Math.floor(items.length / 2);
  const [at, setAt] = useState(middle);
  const [frames, setFrames] = useState<number[]>(() => items.map((_, i) => (i === middle ? 6 : 0)));
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  function turn(to: number) {
    if (to === at) return;
    setAt(to);
    clearInterval(timer.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setFrames(items.map((_, i) => (i === to ? 6 : 0)));
    let step = 0;
    timer.current = setInterval(() => {
      setFrames((all) => all.map((f, i) => (i === to ? Math.min(6, f + 1) : Math.max(0, f - 1))));
      if (++step >= 6) clearInterval(timer.current);
    }, 60);
  }

  const item = items[at];
  return (
    <section aria-label={title} className="overflow-hidden pt-12 lg:pt-16 pb-10 lg:pb-14" style={{ background }}>
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 mb-7 lg:mb-10"><Giant as="h2" max={max}>{title}</Giant></div>
      <div className={styles.rail} style={{ "--at": at, "--n": items.length } as React.CSSProperties}>
        <div aria-hidden="true" className={styles.bar} />
        {items.map((it, i) => (
          <button
            key={i} type="button" onClick={() => turn(i)} onMouseEnter={() => turn(i)} onFocus={() => turn(i)} aria-pressed={i === at} aria-label={it.name}
            className={`${styles.piece} ${it.long ? styles.long : ""}`} style={{ "--i": i, "--side": Math.sign(i - at), zIndex: i === at ? 4 : 2 } as React.CSSProperties}
          >
            {it.strip ? <Turning strip={it.strip} frames={7} frame={frames[i]} className={styles.picture} />
              : <img src={imageUrl(it.image, 700)} alt="" loading="lazy" draggable={false} className={`${styles.picture} object-contain object-top transition-transform duration-500`} style={{ transform: i === at ? undefined : "scaleX(.3)" }} />}
            <span aria-hidden="true" className={styles.touch} />
          </button>
        ))}
      </div>
      <StepsAround name="piece" onStep={(by) => turn((at + by + items.length) % items.length)}><Link href={item.href} className="font-medium hover:underline underline-offset-4">{item.name}</Link><br />{formatPrice(item.price)}</StepsAround>
    </section>
  );
}
