"use client";

import { ChevronDown, Heart, RotateCcw, Truck } from "lucide-react";
import Link from "next/link";
import { ReactNode, useRef, useState } from "react";
import { SizeFinder } from "@/components/size-finder";
import { useCart } from "@/lib/cart-context";
import { discountPercent, formatPrice, imageUrl } from "@/lib/format";
import { bySize, cartItem, isComingSoon, Product } from "@/lib/product";
import { type Fact, fact } from "@/lib/product-info";
import { useWishlist } from "@/lib/wishlist-context";
import { FitGuide } from "./fit-guide";
import { TryOn } from "./try-on";

const DETAILS: Fact[] = ["Fabric", "Fit", "Sleeve", "Season", "Occasion", "Model"];

function Panel({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group/p border-b border-varkaya-dark/15">
      <summary className="flex items-center justify-between py-4 font-medium text-varkaya-dark cursor-pointer list-none">{title}<ChevronDown size={16} strokeWidth={1.5} className="transition-transform group-open/p:rotate-180" /></summary>
      <div className="pb-5 text-varkaya-text leading-relaxed">{children}</div>
    </details>
  );
}

export function ProductDetails({ product, tryOn, freeAbove, estimatedDays, chart, lowerBody, kind }: { product: Product; tryOn: boolean; freeAbove: number | null; estimatedDays: string | null; chart: string[][]; lowerBody: boolean; kind: "shirt" | "trousers" | null }) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const { variants } = product;
  const garment = product.garmentTable ?? [];
  const facts = DETAILS.filter((f) => fact(product, f));

  const sizes = [...new Set(variants.flatMap((v) => v.size ?? []))].sort(bySize);
  const colors = [...new Map(variants.flatMap((v) => (v.color ? [[v.color, v.colorHex] as const] : []))).entries()];

  const [color, setColor] = useState<string | null>(colors.length === 1 ? colors[0][0] : null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [help, setHelp] = useState<"finder" | "garment" | null>(null);
  const [error, setError] = useState("");
  const [measured, setMeasured] = useState("M");
  const panel = useRef<HTMLDivElement>(null);
  const table = garment.length > 1 ? garment : chart;

  const complete = (!sizes.length || !!size) && (!colors.length || !!color);
  const variant = complete ? variants.find((v) => (!sizes.length || v.size === size) && (!colors.length || v.color === color)) : undefined;
  const soldOut = complete ? !variant?.stock : !variants.some((v) => v.stock > 0);
  const inStock = (match: { size?: string; color?: string }) =>
    variants.some((v) => v.stock > 0 && (!match.size || v.size === match.size) && (!match.color || v.color === match.color));

  const soon = isComingSoon(product);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const wishlisted = has(product.id);
  const code = variant?.sku || product.sku;

  function refuse(reason: string) {
    setError(reason);
    // On a phone the button can be far below the choice that is missing.
    panel.current?.scrollIntoView({ block: "nearest" });
  }

  function addToBag() {
    if (colors.length && !color) return refuse("Please choose a colour");
    if (sizes.length && !size) return refuse("Please choose a size");
    if (!variant?.stock) return refuse("This combination is sold out");
    setError("");
    addItem(cartItem(product, variant));
  }

  function chooseSize(s: string) {
    const match = sizes.find((x) => x.toUpperCase() === s.toUpperCase());
    if (!match || !inStock({ size: match, color: color ?? undefined })) return setError(`Size ${s} is sold out${color ? ` in ${color}` : ""}`);
    setSize(match);
    setMeasured(match);
    setError("");
  }

  const buy = soon
    ? <Link href="/#newsletter" className="btn-primary flex-1 min-h-[56px] px-4">Tell me when it arrives</Link>
    : <button onClick={addToBag} disabled={soldOut} className="btn-primary flex-1 min-h-[56px] px-4">{soldOut ? "Sold out" : "Add to bag"}</button>;

  return (
    <>
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,430px)] lg:gap-16 items-start lg:pr-12 w-full max-w-[1680px] mx-auto">
      {/* A row to swipe through on a phone, and one large picture with the others in pairs on a wide screen */}
      <div role="group" aria-label={`Pictures of ${product.name}`} className="flex overflow-x-auto [scrollbar-width:none] snap-x snap-mandatory gap-1 lg:grid lg:grid-cols-2 lg:gap-1.5 lg:overflow-visible bg-varkaya-cream">
        {product.images.map((img, i) => (
          <div key={img.id} className={`flex-none snap-start bg-varkaya-gold/15 overflow-hidden aspect-[4/5] ${product.images.length > 1 ? "w-[88vw] sm:w-[60vw]" : "w-full"} lg:w-auto ${i === 0 || (product.images.length % 2 === 0 && i === product.images.length - 1) ? "lg:col-span-2 lg:aspect-square" : ""}`}>
            <img src={imageUrl(img.url, i ? 1000 : 1600)} alt={i ? `${img.alt || product.name}, picture ${i + 1}` : img.alt || product.name} {...(i ? { loading: "lazy" as const } : { fetchPriority: "high" as const })} className="w-full h-full object-cover" />
          </div>
        ))}
        {product.images.length === 0 && <div className="w-full lg:col-span-2 aspect-[4/5] lg:aspect-square bg-varkaya-gold/15 flex items-center justify-center text-varkaya-text-light">Photo coming soon</div>}
      </div>

      <div ref={panel} className="min-w-0 px-4 sm:px-8 lg:px-0 pt-7 lg:pt-10 pb-6 lg:sticky lg:top-[var(--header-h)] scroll-mt-20">
        <h1 className="font-heading text-4xl lg:text-[2.85rem] leading-[1.05] font-normal mb-2 text-balance">{product.name}</h1>
        <div className="flex items-baseline flex-wrap gap-3 mb-4">
          <span className="text-xl text-varkaya-dark">{formatPrice(product.price)}</span>
          {discount && <><span className="text-varkaya-text-light line-through">{formatPrice(product.compareAtPrice!)}</span><span className="text-sm text-varkaya-green font-medium">{discount}% off</span></>}
        </div>
        {product.description && <p className="text-varkaya-text leading-relaxed whitespace-pre-line mb-6">{product.description}</p>}

        {colors.length > 0 && (
          <fieldset className="mb-6">
            <legend className="font-medium text-varkaya-dark mb-3">Colour{color && `: ${color}`}</legend>
            <div className="flex gap-3 flex-wrap">
              {colors.map(([name, hex]) => {
                const available = inStock({ color: name, size: size ?? undefined });
                const label = available ? name : `${name}, sold out`;
                return (
                  <button key={name} onClick={() => { setColor(name); setError(""); }} aria-pressed={color === name} aria-label={label} title={label}
                    className={`w-10 h-10 rounded-full border border-black/20 ${color === name ? "ring-1 ring-varkaya-dark ring-offset-4 ring-offset-varkaya-cream" : ""} ${available ? "" : "opacity-30"}`} style={{ background: hex || "#ddd" }} />
                );
              })}
            </div>
          </fieldset>
        )}

        {sizes.length > 0 && (
          <fieldset className="mb-4">
            <legend className="font-medium text-varkaya-dark mb-3">Size{size && ` ${size}`}</legend>
            <div className="grid grid-cols-6 gap-1.5">
              {sizes.map((s) => {
                const available = inStock({ size: s, color: color ?? undefined });
                return (
                  <button key={s} onClick={() => { setSize(s); setMeasured(s); setError(""); }} disabled={!available} aria-pressed={size === s}
                    className={`h-12 border ${size === s ? "bg-varkaya-dark text-white border-varkaya-dark" : available ? "border-varkaya-dark/60 hover:border-varkaya-dark" : "border-varkaya-dark/10 text-varkaya-text-light/60 line-through cursor-not-allowed"}`}>{s}</button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="flex flex-wrap gap-x-6 gap-y-1 mb-5">
          {sizes.length > 1 && chart.length > 1 && <button onClick={() => setHelp(help === "finder" ? null : "finder")} aria-expanded={help === "finder"} className="underline underline-offset-4 py-1.5">Find your size</button>}
          {garment.length > 1 && <button onClick={() => setHelp(help === "garment" ? null : "garment")} aria-expanded={help === "garment"} className="underline underline-offset-4 py-1.5">All measurements</button>}
          {table.length > 1 ? <a href="#fit" className="underline underline-offset-4 py-1.5">Measurements</a> : <Link href="/size-guide" className="underline underline-offset-4 py-1.5">Size guide</Link>}
        </div>
        {help === "finder" && <div className="mb-6"><SizeFinder chart={chart} offered={sizes} parts={lowerBody ? ["Waist", "Hips"] : ["Bust", "Waist", "Hips"]} fit={fact(product, "Fit")} onChoose={chooseSize} /></div>}
        {help === "garment" && (
          <div className="mb-6 overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="text-left text-varkaya-text-light mb-2">The finished piece in inches, laid flat. These are not body measurements.</caption>
              <thead><tr className="border-b border-varkaya-dark/20">{garment[0].map((h, i) => <th key={i} scope="col" className="text-left py-2 pr-4 font-medium whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{garment.slice(1).map((r, i) => <tr key={i} className="border-b border-varkaya-dark/10">{r.map((c, j) => (j === 0 ? <th key={j} scope="row" className="text-left py-2 pr-4 font-medium">{c}</th> : <td key={j} className="py-2 pr-4">{c}</td>))}</tr>)}</tbody>
            </table>
          </div>
        )}

        {variant && variant.stock > 0 && variant.stock <= 5 && <p className="text-sm text-varkaya-dark mb-3">Only {variant.stock} left</p>}
        {error && <p role="alert" className="text-sm text-red-700 mb-3">{error}</p>}

        {soon && <p className="text-varkaya-text mb-4">This piece is not for sale yet, and the pictures are examples of the style.</p>}
        <div className="flex gap-3 mb-6">
          {buy}
          <button onClick={() => toggle(product.id)} aria-pressed={wishlisted} aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} className="w-14 flex items-center justify-center border border-varkaya-dark/40 text-varkaya-dark hover:border-varkaya-dark"><Heart size={19} strokeWidth={1.5} fill={wishlisted ? "currentColor" : "none"} /></button>
        </div>

        {product.madeToMeasure && (
          <div className="p-5 bg-varkaya-gold/10 mb-6 text-sm">
            <p className="text-varkaya-dark font-medium mb-1">Also made to your measurements</p>
            <p className="text-varkaya-text mb-3">Tell us your measurements and wishes. You get a quotation first, and pay a 50% advance only after you approve it.</p>
            <Link href={`/custom-tailoring?piece=${encodeURIComponent(product.name)}#request`} className="underline underline-offset-4 text-varkaya-dark">Ask for a custom piece</Link>
          </div>
        )}

        <ul className="space-y-2.5 text-varkaya-text mb-6">
          <li className="flex items-start gap-3"><Truck size={17} strokeWidth={1.5} className="flex-shrink-0 mt-0.5" />{freeAbove === null ? "Delivery across Pakistan" : freeAbove === 0 ? "Free delivery across Pakistan" : `Free delivery on orders over ${formatPrice(freeAbove)}`}{estimatedDays && `, usually ${estimatedDays}`}</li>
          <li className="flex items-start gap-3"><RotateCcw size={17} strokeWidth={1.5} className="flex-shrink-0 mt-0.5" /><Link href="/refund" className="hover:underline underline-offset-4">{discount ? "Sale pieces can be returned when they are faulty" : "Returns within 7 days"}</Link></li>
        </ul>

        {tryOn && <TryOn productId={product.id} />}

        <div className="border-t border-varkaya-dark/15">
          {(facts.length > 0 || code) && (
            <Panel title="Details and fit" open>
              <dl className="space-y-2">
                {facts.map((f) => <div key={f} className="grid grid-cols-[110px_1fr] gap-3"><dt className="text-varkaya-text-light">{f}</dt><dd>{fact(product, f)}</dd></div>)}
                {code && <div className="grid grid-cols-[110px_1fr] gap-3"><dt className="text-varkaya-text-light">Product code</dt><dd>{code}</dd></div>}
              </dl>
            </Panel>
          )}
          {fact(product, "Care") && <Panel title="Care">{fact(product, "Care")}</Panel>}
          <Panel title="Delivery and returns">
            {fact(product, "Dispatch") && <p className="mb-2">Leaves us: {fact(product, "Dispatch")}</p>}
            <p>We deliver across Pakistan. The options and prices are shown at checkout before you pay. See <Link href="/shipping" className="underline">shipping</Link> and <Link href="/refund" className="underline">returns and exchanges</Link>.</p>
          </Panel>
        </div>
      </div>
    </div>

    {table.length > 1 && <FitGuide table={table} finished={table === garment} kind={kind} size={measured} onSize={setMeasured} />}

    {/* Stays at the bottom of the screen on phones while the product is in view */}
    <div className="lg:hidden sticky bottom-0 z-30 flex items-center gap-4 px-4 sm:px-8 py-2.5 bg-varkaya-cream border-t border-varkaya-dark/15">
      <p className="leading-snug"><span className="font-medium">{formatPrice(product.price)}</span>{size && <><br /><span className="text-sm text-varkaya-text-light">Size {size}</span></>}</p>
      {buy}
    </div>
    </>
  );
}
