"use client";

import Link from "next/link";
import { useState } from "react";
import { cutout } from "@/lib/standard-clothes";
import { type Body, estimateSizes, FITS, SHAPES } from "@/lib/size-estimate";

const WIDTHS = [[13, 11, 13], [17, 11, 13], [12, 16, 14], [12, 11, 18]];
const WHY = ["The shirt will sit close.", "One size up gives you room to move.", "Two sizes up gives a loose, dropped shape."];

function Outline({ shape }: { shape: number }) {
  const [b, w, h] = WIDTHS[shape];
  const side = (d: 1 | -1) => `M${20 + d * b} 6C${20 + d * (b + 1)} 18 ${20 + d * w} 22 ${20 + d * w} 30C${20 + d * w} 38 ${20 + d * h} 42 ${20 + d * h} 58`;
  return <svg aria-hidden="true" width="40" height="62" viewBox="0 0 40 62" className="mx-auto mb-2" fill="none" stroke="currentColor" strokeWidth="1.4"><path d={`${side(-1)}${side(1)}`} /></svg>;
}

/** "Get your size" from height, weight, shape and the fit someone likes. */
export function SizeTool({ chart, kind, offered, onChoose }: { chart: string[][]; kind?: "shirt" | "trousers" | null; offered?: string[]; onChoose?: (size: string) => void }) {
  const [body, setBody] = useState<Body>({ height: 162, weight: 60, shape: 0, fit: 0 });
  const sizes = estimateSizes(body, chart);
  if (!sizes) return null;

  const inches = Math.round(body.height / 2.54);
  const trousers = kind === "trousers";
  const size = trousers ? sizes.bottom : sizes.top;
  const has = !!size && (!offered?.length || offered.some((s) => s.toUpperCase() === size.toUpperCase()));
  const slider = (key: "height" | "weight", label: string, min: number, max: number, text: string) => (
    <label className="block mb-6">
      <span className="flex justify-between text-lg mb-1"><span className="font-medium">{label}</span><span className="tabular-nums">{text}</span></span>
      <input type="range" min={min} max={max} value={body[key]} onChange={(e) => setBody({ ...body, [key]: Number(e.target.value) })} aria-valuetext={text} className="w-full h-11 accent-varkaya-primary" />
    </label>
  );
  const choice = (key: "shape" | "fit", label: string, options: readonly string[], height: string) => (
    <fieldset className="mb-6">
      <legend className="font-medium text-lg mb-2.5">{label}</legend>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o, i) => (
          <button key={o} type="button" onClick={() => setBody({ ...body, [key]: i })} aria-pressed={body[key] === i} className={`${height} px-1 border leading-tight ${body[key] === i ? "border-varkaya-dark bg-varkaya-cream ring-1 ring-varkaya-dark" : "border-varkaya-dark/25 hover:border-varkaya-dark"}`}>
            {key === "shape" && <Outline shape={i} />}{o}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <section id="size" className="bg-white px-5 sm:px-8 lg:px-12 py-14 lg:py-28 scroll-mt-[var(--header-h)]">
      <div className="max-w-[1240px] mx-auto grid lg:grid-cols-2 gap-11 lg:gap-24 items-center">
        <div>
          <h2 className="display mb-7 lg:mb-11">Get your size</h2>
          {slider("height", "Height", 140, 190, `${body.height} cm, ${Math.floor(inches / 12)} ft ${inches % 12} in`)}
          {slider("weight", "Weight", 38, 110, `${body.weight} kg`)}
          {choice("shape", "Body shape", SHAPES, "min-h-[120px] py-2")}
          {!trousers && choice("fit", "How should the shirt sit?", FITS, "min-h-[58px]")}
        </div>
        <div className="bg-varkaya-cream p-5 sm:p-8 lg:p-11">
          <div className="grid grid-cols-[1fr_130px] sm:grid-cols-[1fr_210px] items-end gap-4">
            <div aria-live="polite">
              <p className="text-lg">{trousers ? "Your trouser size" : "Your shirt size"}</p>
              <p className="-ml-1.5 text-[112px] sm:text-[160px] lg:text-[190px] leading-none tracking-[-0.06em]">{size ?? "?"}</p>
              {(trousers ? sizes.top : sizes.bottom) && <p className="text-lg">{trousers ? `Shirts ${sizes.top}` : `Trousers ${sizes.bottom}`}</p>}
            </div>
            <div aria-hidden="true" className="overflow-hidden"><img src={cutout(trousers ? "straight-trouser-ink" : "line-shirt-white")} alt="" className="w-full h-auto origin-top transition-transform duration-500" style={{ transform: trousers ? undefined : `scale(${0.84 + body.fit * 0.08}, ${0.88 + body.fit * 0.04})` }} /></div>
          </div>
          <p className="mt-6 text-lg">{size ? <>We estimate a {sizes.bust} inch bust. {!trousers && WHY[body.fit]}</> : "This is past our largest size. Send us your measurements and we will tell you what we can make."}</p>
          <p className="mt-2.5 mb-6 text-varkaya-text-light">This is an estimate. If you have a tape, check it against the measurements.</p>
          {!size ? <Link href="/custom-tailoring#request" className="buy-button">Send my measurements</Link>
            : onChoose ? <button type="button" onClick={() => onChoose(size)} disabled={!has} className="buy-button">{has ? `Use size ${size}` : `Size ${size} is not made in this piece`}</button>
              : <Link href="/products" className="buy-button">See the clothes</Link>}
        </div>
      </div>
    </section>
  );
}
