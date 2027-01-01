"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { ReactNode, RefObject, useRef, useState } from "react";
import { imageUrl } from "@/lib/format";
import { blockOf, BLOCKS, isCutout, isDark, picturesOf } from "@/lib/standard-clothes";
import { Beam } from "./stage";
import { Turning } from "./turning";

/** Products with pictures from twelve sides, in these colours, with and without a scarf and a tie. */
const TURNS: Record<string, string[]> = { "line-shirt": ["White", "Pale stripe", "Sand", "Oxblood", "Ink"] };
const PAIRS: [string, string][] = [[BLOCKS.oxblood, BLOCKS.stone], [BLOCKS.stone, BLOCKS.sky], [BLOCKS.bark, BLOCKS.sky], [BLOCKS.clay, "#E9E2D6"], [BLOCKS.sky, BLOCKS.oxblood]];
const SIDES = 12;

interface Shown { slug: string; name: string; images: { url: string; alt?: string | null }[] }
/** True while a product is shown by our model that can be turned, which ends with its first photograph. */
export const canTurn = (p: Shown) => p.slug in TURNS && picturesOf(p).every(isCutout);

/** The product in front of blocks of its colour. The model turns when it is dragged, and photographs can be browsed. */
export function ProductStage({ product, colour, scarf, tie, stageRef }: { product: Shown; colour: string | null; scarf: boolean; tie: boolean; stageRef: RefObject<HTMLDivElement | null> }) {
  const [side, setSide] = useState(0);
  const drag = useRef<{ x: number; side: number } | null>(null);
  const turns = canTurn(product);
  const pictures = picturesOf(product, colour);
  const count = turns ? SIDES : pictures.length;
  const at = ((side % count) + count) % count;
  const shade = Math.max(0, TURNS[product.slug]?.findIndex((c) => c.toLowerCase() === colour?.toLowerCase()) ?? 0);
  const [left, right] = turns ? PAIRS[shade] : [blockOf(product, colour), BLOCKS.stone];
  const words = product.name.replace(/^The /, "").split(" ");
  const longest = Math.max(...words.map((w) => w.length), 4);
  const photo = !turns && !!pictures[at] && !isCutout(pictures[at]);

  function onMove(e: React.PointerEvent) {
    if (!drag.current) return;
    setSide(drag.current.side + Math.round((drag.current.x - e.clientX) / (turns ? 34 : 120)));
  }
  const button = (label: string, by: number, icon: ReactNode) => <button type="button" onClick={() => setSide(side + by)} aria-label={label} className="w-12 h-12 flex items-center justify-center hover:bg-black/5">{icon}</button>;

  return (
    <div
      ref={stageRef} onPointerDown={(e) => { drag.current = { x: e.clientX, side }; }} onPointerMove={onMove} onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}
      className={`relative h-[560px] lg:h-[max(640px,calc(100svh-var(--header-h)))] lg:max-h-[960px] overflow-hidden select-none touch-pan-y transition-colors duration-700 ${count > 1 ? "cursor-grab active:cursor-grabbing" : ""}`} style={{ background: left }}
    >
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[44%] lg:left-auto lg:top-0 lg:h-auto lg:w-[46%] transition-colors duration-700" style={{ background: right }} />
      <Beam opacity={0.5} left="14%" width="70%" speed={0.05} />
      <p aria-hidden="true" className={`giant absolute z-[1] left-2.5 lg:left-9 top-5 lg:top-11 !leading-[0.8] transition-colors duration-700 ${isDark(left) ? "text-white" : "text-varkaya-dark"}`} style={{ fontSize: `min(${Math.round(1650 / longest)}px, ${Math.round(118 / longest)}vw)` }}>{words.slice(0, 2).map((w) => <span key={w} className="block">{w}</span>)}</p>
      {turns ? (
        <Turning strip={`/images/turn/line-shirt-${shade}${scarf ? "s" : ""}${tie ? "t" : ""}.webp`} frames={SIDES} frame={at} label={`${product.name}, worn. It can be turned.`} className="absolute z-[2] left-1/2 lg:left-[58%] bottom-0 h-[97%] aspect-[520/680] max-w-none -translate-x-1/2 drop-shadow-[44px_24px_34px_rgba(20,10,8,.35)]" />
      ) : pictures.length === 0 ? <p className="absolute inset-0 z-[2] flex items-center justify-center text-lg">Photo coming soon</p> : pictures.map((url, i) => (
        <img
          key={url} src={imageUrl(url, 1400)} alt={i === at ? product.images[i]?.alt || product.name : ""} draggable={false} {...(i ? { loading: "lazy" as const } : { fetchPriority: "high" as const })}
          className={`absolute z-[2] transition-opacity duration-500 ${i === at ? "opacity-100" : "opacity-0"} ${isCutout(url) ? "left-1/2 lg:left-[56%] bottom-0 h-[92%] w-auto max-w-none -translate-x-1/2 drop-shadow-[36px_24px_30px_rgba(20,10,8,.35)]" : "inset-0 w-full h-full object-cover"}`}
        />
      ))}
      {count > 1 && (
        <div className="absolute z-[4] left-3 lg:left-12 bottom-3 lg:bottom-11 flex gap-2 text-varkaya-dark">
          <span className="flex bg-varkaya-cream">{button(turns ? "Turn left" : "Previous picture", -1, <ChevronLeft size={22} strokeWidth={1.5} />)}{button(turns ? "Turn right" : "Next picture", 1, <ChevronRight size={22} strokeWidth={1.5} />)}</span>
          <span className="bg-varkaya-cream px-4 flex items-center">{turns ? "Drag to turn" : `${at + 1} of ${count}`}</span>
        </div>
      )}
      {photo && <span className="sr-only">{product.name}</span>}
    </div>
  );
}

export const sampleColours = (slug: string) => TURNS[slug] ?? [];
