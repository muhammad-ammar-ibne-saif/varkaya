"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";
import { bySize, cartItem, isComingSoon, Product, Variant } from "@/lib/product";
import styles from "./outfit-rail.module.css";
import { useToast } from "./toast";

/** One hanger: a product in one colour, with a cut-out picture of it. */
export interface RailPiece { colour: string; image: string; product: Product }

/** What can be ordered in this colour. A product without colours comes in the one that is shown. */
function sizesOf({ product, colour }: RailPiece): Variant[] {
  return product.variants
    .filter((v) => v.stock > 0 && (!v.color || v.color.toLowerCase() === colour.toLowerCase()))
    .sort((a, b) => bySize(a.size ?? "", b.size ?? ""));
}
/** The next hanger that can be ordered, or simply the next one when none can. */
function nextOf(pieces: RailPiece[]): number {
  const ready = pieces.findIndex((p, i) => i > 0 && sizesOf(p).length > 0);
  return ready > 0 ? ready : pieces.some((p) => sizesOf(p).length > 0) ? 0 : 1 % pieces.length;
}
const nameOf = (p: RailPiece) => `${p.product.name}, ${p.colour.toLowerCase()}`;

/** A clothing rail. Shirts hang on the left and trousers on the right, and the chosen ones turn to the front as an outfit. */
export function OutfitRail({ tops, bottoms, title, subtitle, wall, phoneWall }: { tops: RailPiece[]; bottoms: RailPiece[]; title: string; subtitle: string; wall: string; phoneWall: string }) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const [top, setTop] = useState(0);
  const [bottom, setBottom] = useState(0);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const touched = useRef(false);

  // One change shortly after arrival shows that the rail can be used. Then it waits for the visitor.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers = [
      setTimeout(() => { if (!touched.current) setTop(nextOf(tops)); }, 1400),
      setTimeout(() => { if (!touched.current) setBottom(nextOf(bottoms)); }, 2100),
    ];
    return () => timers.forEach(clearTimeout);
  }, [tops, bottoms]);

  const rows = [
    { label: "shirt", pieces: tops, at: top, set: setTop, className: styles.top, width: 320, height: 454 },
    { label: "trousers", pieces: bottoms, at: bottom, set: setBottom, className: styles.bottom, width: 240, height: 636 },
  ];
  const outfit = [tops[top], bottoms[bottom]];
  const soon = outfit.some((p) => isComingSoon(p.product));
  const soldOut = !soon && outfit.some((p) => sizesOf(p).length === 0);
  const total = outfit.reduce((sum, p) => sum + Number(p.product.price), 0);
  const variantOf = (p: RailPiece) => { const sizes = sizesOf(p); return sizes.length === 1 ? sizes[0] : sizes.find((v) => v.id === chosen[p.product.id]); };

  function choose(set: (i: number) => void, i: number) {
    touched.current = true;
    set(i);
  }

  function add() {
    touched.current = true;
    const missing = outfit.filter((p) => !variantOf(p));
    if (missing.length) return toast(`Please choose a size for ${missing.map((p) => p.product.name).join(" and ")}`, "error");
    for (const p of outfit) addItem({ ...cartItem(p.product, variantOf(p)!), image: p.product.images[0]?.url ?? p.image });
  }

  return (
    <section data-under-header aria-label="Put an outfit together" className={styles.stage}>
      <picture>
        <source media="(min-width: 1024px)" srcSet={wall} />
        <img src={phoneWall} alt="" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover" />
      </picture>

      <div className={styles.clothes}>
        <img src="/images/rail/shadow.webp" alt="" width={500} height={1740} className={styles.shadow} />
        <div className={styles.bar} aria-hidden="true" />
        {rows.map((row) => row.pieces.map((p, i) => (
          <button
            key={row.label + i} onClick={() => choose(row.set, i)} aria-pressed={row.at === i} aria-label={nameOf(p)} title={nameOf(p)}
            className={`${styles.piece} ${row.className}`} style={{ "--i": i, "--n": row.pieces.length } as CSSProperties}
          >
            <img src={p.image} alt="" width={row.width} height={row.height} draggable={false} />
          </button>
        )))}
      </div>

      <div className={styles.words}>
        <div className="lg:max-w-md">
          <h1 className="font-heading text-[2.15rem] sm:text-5xl lg:text-[4.75rem] leading-none tracking-[-0.035em] text-balance mb-3 lg:mb-5">{title}</h1>
          {subtitle && <p className="hidden lg:block text-lg max-w-xs">{subtitle}</p>}
        </div>

        <div className="lg:w-[320px]">
          <div className="lg:hidden mb-3">
            {rows.map((row) => (
              <div key={row.label} className="flex items-center border-t border-varkaya-dark/25">
                <span aria-live="polite" className="flex-1 min-w-0">{nameOf(row.pieces[row.at])}</span>
                <button onClick={() => choose(row.set, (row.at + row.pieces.length - 1) % row.pieces.length)} aria-label={`Previous ${row.label}`} className="w-11 h-11 flex items-center justify-center"><ChevronLeft size={21} strokeWidth={1.5} /></button>
                <button onClick={() => choose(row.set, (row.at + 1) % row.pieces.length)} aria-label={`Next ${row.label}`} className="w-11 h-11 flex items-center justify-center"><ChevronRight size={21} strokeWidth={1.5} /></button>
              </div>
            ))}
          </div>
          <p aria-live="polite" className="hidden lg:block text-lg leading-relaxed mb-4">{nameOf(outfit[0])}<br />{nameOf(outfit[1])}<br />{formatPrice(total)}</p>

          {!soon && !soldOut && (
            <div className="grid grid-cols-2 gap-2 mb-2">
              {outfit.map((p) => sizesOf(p).length > 1 && (
                <select key={p.product.id} aria-label={`Size of ${p.product.name}`} value={variantOf(p)?.id ?? ""} onChange={(e) => { touched.current = true; setChosen({ ...chosen, [p.product.id]: e.target.value }); }} className="min-w-0 h-12 px-3 border border-varkaya-dark/40 bg-white/80 text-base">
                  <option value="">{p === outfit[0] ? "Shirt size" : "Trouser size"}</option>
                  {sizesOf(p).map((v) => <option key={v.id} value={v.id}>{v.size ?? "One size"}</option>)}
                </select>
              ))}
            </div>
          )}
          {soon ? <Link href="#newsletter" className="btn-primary w-full px-4">Tell me when it arrives<span className="lg:hidden">, {formatPrice(total)}</span></Link>
            : <button onClick={add} disabled={soldOut} className="btn-primary w-full px-4">{soldOut ? "Sold out in this colour" : <>Add the outfit<span className="lg:hidden">, {formatPrice(total)}</span></>}</button>}
          {soon && <p className="mt-2 text-sm text-varkaya-text">Drawings in sample colours. Not for sale yet.</p>}
        </div>
      </div>
    </section>
  );
}
