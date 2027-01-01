"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Beam, Giant } from "@/components/stage";
import { StepsAround } from "@/components/round-button";
import { TellMe } from "@/components/tell-me";
import { useToast } from "@/components/toast";
import { formatPrice, imageUrl } from "@/lib/format";
import { cartItem, isComingSoon, type Product, sizesIn } from "@/lib/product";
import { outfitPicture } from "@/lib/standard-clothes";
import { useAddToCart } from "@/lib/use-add-to-cart";

export interface Worn { product: Product; colour: string | null }
export interface Outfit { title: string; /** One of our own outfits, which can also wear the scarf and the tie. */ picture?: string; image?: string; pieces: Worn[] }

const nameOf = ({ product, colour }: Worn) => (colour ? `${product.name}, ${colour.toLowerCase()}` : product.name);

/** Whole outfits side by side. Each piece can be left out, a scarf and a tie can be added, and the price is for all of it. */
export function OutfitBuilder({ title, outfits, scarf, tie }: { title: string; outfits: Outfit[]; scarf: Product | null; tie: Product | null }) {
  const { add, added } = useAddToCart();
  const { toast } = useToast();
  const [at, setAt] = useState(0);
  const [without, setWithout] = useState<string[]>([]);
  const [extras, setExtras] = useState({ scarf: false, tie: false });
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const stage = useRef<HTMLDivElement>(null);
  const count = outfits.length;
  const outfit = outfits[at];

  const chosen: Worn[] = [
    ...outfit.pieces.filter((p) => !without.includes(p.product.id)),
    ...(extras.scarf && scarf ? [{ product: scarf, colour: null }] : []),
    ...(extras.tie && tie ? [{ product: tie, colour: null }] : []),
  ];
  const total = chosen.reduce((sum, p) => sum + Number(p.product.price), 0);
  const soon = chosen.some((p) => isComingSoon(p.product));
  const variantOf = (p: Worn) => { const all = sizesIn(p.product, p.colour); return all.length === 1 ? all[0] : all.find((v) => v.id === sizes[p.product.id + p.colour]); };
  const soldOut = !soon && chosen.some((p) => sizesIn(p.product, p.colour).length === 0);

  const show = (i: number) => { setAt((i + count) % count); setWithout([]); };

  function addAll() {
    const missing = chosen.filter((p) => !variantOf(p));
    if (missing.length) return toast(`Choose a size for ${missing.map((p) => p.product.name).join(" and ")}`, "error");
    void add(chosen.map((p) => cartItem(p.product, variantOf(p)!)), stage.current);
  }

  const extra = (key: "scarf" | "tie", product: Product | null) => product && (
    <button type="button" onClick={() => setExtras({ ...extras, [key]: !extras[key] })} aria-pressed={extras[key]} className={`grid grid-cols-[26px_1fr] gap-3 items-center min-h-[68px] px-3 border text-left leading-tight ${extras[key] ? "border-varkaya-dark bg-white" : "border-varkaya-dark/35 hover:border-varkaya-dark"}`}>
      <span aria-hidden="true" className="w-[26px] h-[26px] rounded-full bg-varkaya-primary" />
      <span><span className="font-medium">{extras[key] ? `${key === "scarf" ? "Scarf" : "Tie"} added` : `Add ${key}`}</span><br />{formatPrice(product.price)}</span>
    </button>
  );

  return (
    <section id="outfits" className="relative overflow-hidden bg-block-clay scroll-mt-[var(--header-h)]">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[330px] lg:h-auto lg:right-auto lg:bottom-0 lg:w-[34%] bg-varkaya-primary" />
      <Beam opacity={0.3} left="20%" width="56%" speed={0.1} />
      <div className="relative max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-14 lg:pt-16 pb-12 lg:pb-14">
        <div data-move="0.06"><Giant as="h2" max={150} room={0.9} className="text-white">{title}</Giant></div>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_392px] gap-6 lg:gap-12 items-center">
          <div>
            <div ref={stage} className="relative h-[470px] sm:h-[600px] lg:h-[680px] -mx-5 sm:mx-0 mt-3 lg:mt-0">
              {outfits.map((o, i) => {
                let away = (i - at + count) % count;
                if (away > count / 2) away -= count;
                const far = Math.abs(away);
                const picture = (s: boolean, t: boolean) => <img src={outfitPicture(o.picture!, s, t)} alt="" loading="lazy" draggable={false} className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${s === extras.scarf && t === extras.tie ? "opacity-100" : "opacity-0"}`} />;
                return (
                  <button
                    key={i} type="button" onClick={() => show(i)} aria-label={o.title} aria-pressed={!far} tabIndex={far > 2 ? -1 : 0}
                    className="absolute left-1/2 bottom-0 h-full aspect-[46/100] -translate-x-1/2 origin-[50%_98%] transition-all duration-700 ease-[cubic-bezier(.3,.7,.1,1)]"
                    style={{ transform: `translateX(calc(-50% + ${Math.sign(away)} * ${[0, 58, 95][far] ?? 120}%)) scale(${[1, 0.76, 0.6][far] ?? 0.5})`, opacity: [1, 0.8, 0.45][far] ?? 0, filter: far ? `blur(${far * 1.5}px) brightness(.88)` : undefined, zIndex: 5 - far, pointerEvents: far > 2 ? "none" : undefined }}
                  >
                    <span aria-hidden="true" className="absolute left-[14%] right-[6%] bottom-0 h-6 rounded-full bg-[#170c0a]/45 blur-xl" />
                    {o.picture ? (far > 2 ? null : <>{picture(false, false)}{scarf && picture(true, false)}{tie && picture(false, true)}{scarf && tie && picture(true, true)}</>)
                      : o.image && <img src={imageUrl(o.image, 900)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-contain object-bottom" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-4"><StepsAround name="outfit" onStep={(by) => show(at + by)}><span className="text-xl lg:text-2xl font-medium">{outfit.title}</span></StepsAround></div>
          </div>

          <div className="bg-varkaya-cream px-[18px] sm:px-7 py-6 lg:py-7 shadow-[0_40px_70px_rgba(40,16,10,.25)]">
            <h3 className="text-2xl font-medium tracking-[-0.02em] mb-2">In this outfit</h3>
            <ul>
              {outfit.pieces.map((p) => {
                const out = without.includes(p.product.id);
                const all = sizesIn(p.product, p.colour);
                return (
                  <li key={p.product.id} className={`grid grid-cols-[1fr_auto_auto] gap-3 items-center py-3 border-b border-varkaya-dark/20 ${out ? "opacity-60" : ""}`}>
                    <span><Link href={`/products/${p.product.slug}`} className="hover:underline underline-offset-4">{nameOf(p)}</Link><br /><span className="text-varkaya-text-light">{formatPrice(p.product.price)}</span></span>
                    {!out && all.length > 1 ? (
                      <select aria-label={`Size of ${p.product.name}`} value={sizes[p.product.id + p.colour] ?? ""} onChange={(e) => setSizes({ ...sizes, [p.product.id + p.colour]: e.target.value })} className="h-11 px-2 border border-varkaya-dark/40 bg-white">
                        <option value="">Size</option>
                        {all.map((v) => <option key={v.id} value={v.id}>{v.size ?? "One size"}</option>)}
                      </select>
                    ) : <span />}
                    <button type="button" onClick={() => setWithout(out ? without.filter((id) => id !== p.product.id) : [...without, p.product.id])} aria-label={`${out ? "Put back" : "Leave out"} ${p.product.name}`} className="min-h-11 min-w-16 text-right underline underline-offset-4">{out ? "Add" : "Remove"}</button>
                  </li>
                );
              })}
            </ul>
            {(scarf || tie) && <div className="grid grid-cols-2 gap-2 my-[18px]">{extra("scarf", scarf)}{extra("tie", tie)}</div>}
            <div className="flex justify-between items-center mb-3 mt-3"><span className="text-varkaya-text-light">{chosen.length} {chosen.length === 1 ? "piece" : "pieces"}</span><Link href="/size-guide" className="py-2 underline underline-offset-4">Get my size</Link></div>
            {soon && chosen.length > 0 ? <TellMe total={total} /> : (
              <button type="button" onClick={addAll} disabled={!chosen.length || soldOut} className="buy-button"><span>{added ? "Added to cart" : !chosen.length ? "Choose a piece" : soldOut ? "Sold out" : chosen.length > 1 ? "Add the outfit" : "Add to cart"}</span><span className="tabular-nums">{formatPrice(total)}</span></button>
            )}
            <Link href={`/fitting-room?pieces=${chosen.map((p) => p.product.slug).join(",")}`} className="line-button mt-2">See it on me</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
