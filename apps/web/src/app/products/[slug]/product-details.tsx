"use client";

import { Heart, Plus } from "lucide-react";
import Link from "next/link";
import { ReactNode, useRef, useState } from "react";
import { canTurn, ProductStage, sampleColours } from "@/components/product-stage";
import { ProductThumb } from "@/components/product-picture";
import { SizeTool } from "@/components/size-tool";
import { TellMe } from "@/components/tell-me";
import { discountPercent, formatPrice } from "@/lib/format";
import { bySize, cartItem, isComingSoon, type Product, sizesIn, type Variant } from "@/lib/product";
import { type Fact, fact } from "@/lib/product-info";
import { PIECES, pieceOf } from "@/lib/standard-clothes";
import { useAddToCart } from "@/lib/use-add-to-cart";
import { useWishlist } from "@/lib/wishlist-context";
import { FitGuide } from "./fit-guide";

const DETAILS: Fact[] = ["Fabric", "Fit", "Sleeve", "Season", "Occasion", "Model"];

function Panel({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group/p border-t border-varkaya-dark">
      <summary className="flex items-center justify-between gap-4 min-h-[66px] text-xl lg:text-[23px] font-medium cursor-pointer list-none">{title}<Plus size={22} strokeWidth={1.5} className="transition-transform group-open/p:rotate-45 flex-shrink-0" /></summary>
      <div className="pb-6 text-lg max-w-[38em]">{children}</div>
    </details>
  );
}

interface Props { product: Product; /** Pieces that can be added to make an outfit. */ extras: Product[]; freeAbove: number | null; estimatedDays: string | null; chart: string[][]; kind: "shirt" | "trousers" | null }

export function ProductDetails({ product, extras, freeAbove, estimatedDays, chart, kind }: Props) {
  const { add, added } = useAddToCart();
  const { has, toggle } = useWishlist();
  const { variants } = product;
  const garment = product.garmentTable ?? [];
  const facts = DETAILS.filter((f) => fact(product, f));
  const soon = isComingSoon(product);

  const sizes = [...new Set(variants.flatMap((v) => v.size ?? []))].sort(bySize);
  const sold = [...new Map(variants.flatMap((v) => (v.color ? [[v.color, v.colorHex] as const] : []))).entries()];
  // Until a piece is for sale, its model is shown in sample colours.
  const samples = soon && canTurn(product) ? sampleColours(product.slug).map((c) => [c, PIECES[pieceOf(product.slug, c)!].hex] as const) : [];
  const colors = sold.length ? sold : samples;

  const [color, setColor] = useState<string | null>(colors.length === 1 || samples.length ? colors[0]?.[0] ?? null : null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [measured, setMeasured] = useState("M");
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const table = garment.length > 1 ? garment : chart;

  const needsColor = sold.length > 0;
  const complete = (!sizes.length || !!size) && (!needsColor || !!color);
  const variant = complete ? variants.find((v) => (!sizes.length || v.size === size) && (!needsColor || v.color === color)) : undefined;
  const soldOut = complete ? !variant?.stock : !variants.some((v) => v.stock > 0);
  const inStock = (match: { size?: string; color?: string }) => variants.some((v) => v.stock > 0 && (!match.size || v.size === match.size) && (!match.color || v.color === match.color));

  const discount = discountPercent(product.price, product.compareAtPrice);
  const wishlisted = has(product.id);
  const code = variant?.sku || product.sku;

  const withIt = extras.filter((e) => e.id in chosen);
  const total = [product, ...withIt].reduce((sum, p) => sum + Number(p.price), 0);
  const anySoon = soon || withIt.some(isComingSoon);
  const extraVariant = (e: Product): Variant | undefined => { const all = sizesIn(e, null); return all.length === 1 ? all[0] : all.find((v) => v.id === chosen[e.id]); };

  function switchExtra(e: Product) {
    const { [e.id]: was, ...rest } = chosen;
    // The same size as the main piece is a good start.
    setChosen(was === undefined ? { ...chosen, [e.id]: sizesIn(e, null).find((v) => v.size === size)?.id ?? "" } : rest);
    setError("");
  }

  function refuse(reason: string) {
    setError(reason);
    // On a phone the button can be far below the choice that is missing.
    panel.current?.scrollIntoView({ block: "nearest" });
  }

  function addToCart() {
    if (needsColor && !color) return refuse("Please choose a colour");
    if (sizes.length && !size) return refuse("Please choose a size");
    if (!variant?.stock) return refuse("This combination is sold out");
    const missing = withIt.filter((e) => !extraVariant(e));
    if (missing.length) return refuse(`Please choose a size for ${missing.map((e) => e.name).join(" and ")}`);
    setError("");
    void add([cartItem(product, variant), ...withIt.map((e) => cartItem(e, extraVariant(e)!))], stage.current);
  }

  function chooseSize(s: string) {
    const match = sizes.find((x) => x.toUpperCase() === s.toUpperCase());
    setMeasured(s);
    if (!match) return;
    if (!inStock({ size: match, color: needsColor && color ? color : undefined })) return setError(`Size ${s} is sold out${color ? ` in ${color}` : ""}`);
    setSize(match);
    setError("");
    panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const buy = anySoon ? <TellMe total={total} /> : (
    <button type="button" onClick={addToCart} disabled={soldOut} className="buy-button"><span>{added ? "Added to cart" : soldOut ? "Sold out" : withIt.length ? "Add the outfit" : "Add to cart"}</span><span className="tabular-nums">{formatPrice(total)}</span></button>
  );

  return (
    <>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)] items-stretch">
        <ProductStage product={product} colour={color} scarf={withIt.some((e) => e.slug === "scarf")} tie={withIt.some((e) => e.slug === "tie")} stageRef={stage} />

        <div ref={panel} className="min-w-0 px-5 sm:px-8 lg:pl-10 lg:pr-12 py-6 lg:py-8 scroll-mt-[var(--header-h)]">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-[44px] lg:text-[52px] leading-none font-medium tracking-[-0.045em] text-balance">{product.name}</h1>
            <button type="button" onClick={() => toggle(product.id)} aria-pressed={wishlisted} aria-label={wishlisted ? "Remove from the wishlist" : "Save to the wishlist"} className="w-11 h-11 flex items-center justify-center flex-shrink-0"><Heart size={24} strokeWidth={1.5} fill={wishlisted ? "currentColor" : "none"} /></button>
          </div>
          <div className="flex justify-between items-baseline gap-4 mt-1.5">
            <p className="text-2xl">{formatPrice(product.price)}{discount && <><s className="ml-3 text-lg text-varkaya-text-light">{formatPrice(product.compareAtPrice!)}</s><span className="ml-2 text-lg text-varkaya-green">{discount}% off</span></>}</p>
            {color && <p aria-live="polite">{color}</p>}
          </div>

          {colors.length > 0 && (
            <div role="group" aria-label={samples.length ? "Sample colour" : "Colour"} className="flex flex-wrap gap-3 mt-3.5 ml-1">
              {colors.map(([name, hex]) => {
                const available = soon || inStock({ color: name, size: size ?? undefined });
                const label = available ? name : `${name}, sold out`;
                return <button key={name} type="button" onClick={() => { setColor(name); setError(""); }} aria-pressed={color === name} aria-label={label} title={label} className={`w-10 h-10 rounded-full ${color === name ? "ring-2 ring-varkaya-dark ring-offset-[3px] ring-offset-varkaya-cream" : "ring-1 ring-varkaya-dark/50"} ${available ? "" : "opacity-30"}`} style={{ background: hex || "#ddd" }} />;
              })}
            </div>
          )}
          {product.description && <p className="mt-4 whitespace-pre-line">{product.description}</p>}

          <div className="flex justify-between items-center mt-4 mb-1"><p className="font-medium">{sizes.length ? `Size${size ? ` ${size}` : ""}` : ""}</p>{chart.length > 1 ? <a href="#size" className="py-2 underline underline-offset-4">Get my size</a> : <Link href="/size-guide" className="py-2 underline underline-offset-4">Size guide</Link>}</div>
          {sizes.length > 0 && (
            <div role="group" aria-label="Size" className="grid grid-cols-6 gap-1.5">
              {sizes.map((s) => {
                const available = inStock({ size: s, color: color ?? undefined });
                return <button key={s} type="button" onClick={() => { setSize(s); setMeasured(s); setError(""); }} disabled={!available} aria-pressed={size === s} className={`min-h-[46px] border font-medium ${size === s ? "bg-varkaya-dark text-white border-varkaya-dark" : available ? "border-varkaya-dark/50 hover:border-varkaya-dark" : "border-varkaya-dark/15 text-varkaya-text-light/70 line-through cursor-not-allowed"}`}>{s}</button>;
              })}
            </div>
          )}

          {extras.length > 0 && (
            <div className="mt-5">
              <h2 className="text-lg font-medium mb-2.5">Make it an outfit</h2>
              <div className="grid gap-1.5">
                {extras.map((e) => {
                  const on = e.id in chosen;
                  const all = sizesIn(e, null);
                  return (
                    <div key={e.id} className={`border ${on ? "border-varkaya-dark bg-white" : "border-varkaya-dark/30 hover:border-varkaya-dark"}`}>
                      <button type="button" onClick={() => switchExtra(e)} aria-pressed={on} className="grid grid-cols-[44px_1fr_auto] gap-3.5 items-center w-full min-h-[62px] pl-2 pr-3.5 py-1 text-left leading-snug"><ProductThumb product={e} className="h-[52px]" /><span>{e.name}<br /><span className="text-varkaya-text-light">{formatPrice(e.price)}</span></span><span className="font-medium">{on ? "Added" : "Add"}</span></button>
                      {on && all.length > 1 && (
                        <select aria-label={`Size of ${e.name}`} value={chosen[e.id]} onChange={(ev) => setChosen({ ...chosen, [e.id]: ev.target.value })} className="w-full min-h-11 px-3 border-t border-varkaya-dark/20 bg-white">
                          <option value="">Choose a size</option>
                          {all.map((v) => <option key={v.id} value={v.id}>{[v.size, v.color].filter(Boolean).join(", ")}</option>)}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {variant && variant.stock > 0 && variant.stock <= 5 && <p className="mt-4">Only {variant.stock} left</p>}
          {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
          <div className="hidden lg:block mt-5">{buy}</div>
          <Link href={`/fitting-room?pieces=${[product, ...withIt].map((p) => p.slug).join(",")}`} className="line-button mt-4 lg:mt-2">See it on me</Link>
          {soon && <p className="mt-4">This piece is not for sale yet. The pictures show our model in sample colours.</p>}
          <p className="mt-4 text-varkaya-text">{freeAbove === null ? "We deliver across Pakistan" : freeAbove === 0 || Number(product.price) >= freeAbove ? "Free delivery across Pakistan" : `Free delivery on orders over ${formatPrice(freeAbove)}`}{estimatedDays && `, usually ${estimatedDays}`}. <Link href="/refund" className="underline underline-offset-4">{discount ? "Sale pieces can be returned when they are faulty" : "Returns within 7 days"}</Link>.</p>
        </div>
      </div>

      {chart.length > 1 && <SizeTool chart={chart} kind={kind} offered={sizes} onChoose={soon ? undefined : chooseSize} />}
      {table.length > 1 && <FitGuide table={table} finished={table === garment} kind={kind} size={measured} onSize={setMeasured} />}

      <div className="max-w-[1240px] w-full mx-auto px-5 sm:px-8 lg:px-12 pb-14 lg:pb-24">
        {(facts.length > 0 || code) && (
          <Panel title="Details" open>
            <dl className="space-y-2">
              {facts.map((f) => <div key={f} className="grid grid-cols-[120px_1fr] gap-3"><dt className="text-varkaya-text-light">{f}</dt><dd>{fact(product, f)}</dd></div>)}
              {code && <div className="grid grid-cols-[120px_1fr] gap-3"><dt className="text-varkaya-text-light">Code</dt><dd>{code}</dd></div>}
            </dl>
          </Panel>
        )}
        {fact(product, "Care") && <Panel title="Care">{fact(product, "Care")}</Panel>}
        {product.madeToMeasure && <Panel title="Made to your measurements"><p className="mb-4">Tell us your measurements and wishes. You get a quotation first, and pay a 50% advance only after you approve it.</p><Link href={`/custom-tailoring?piece=${encodeURIComponent(product.name)}#request`} className="underline underline-offset-4">Ask for a custom piece</Link></Panel>}
        <Panel title="Delivery and returns">{fact(product, "Dispatch") && <p className="mb-2">Leaves us: {fact(product, "Dispatch")}</p>}<p>The options and prices are shown at checkout before you pay. Read about <Link href="/shipping" className="underline underline-offset-4">delivery</Link> and <Link href="/refund" className="underline underline-offset-4">returns and exchanges</Link>.</p></Panel>
        <div className="border-t border-varkaya-dark" />
      </div>

      {/* Stays at the bottom of the screen on phones while the product is in view */}
      <div className="lg:hidden sticky bottom-0 z-30 px-3 sm:px-8 py-2.5 bg-varkaya-cream border-t border-varkaya-dark/20">{buy}</div>
    </>
  );
}
