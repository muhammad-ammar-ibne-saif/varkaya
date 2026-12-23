"use client";

import { ChevronDown, Heart, RotateCcw, Truck } from "lucide-react";
import Link from "next/link";
import { ReactNode, useState } from "react";
import { SizeFinder } from "@/components/size-finder";
import { useCart } from "@/lib/cart-context";
import { discountPercent, formatPrice, imageUrl } from "@/lib/format";
import { bySize, cartItem, isComingSoon, Product } from "@/lib/product";
import { Fact, garmentTable, isMadeToMeasure, productInfo } from "@/lib/product-info";
import { useWishlist } from "@/lib/wishlist-context";
import { TryOn } from "./try-on";

const DETAILS: Fact[] = ["Fabric", "Fit", "Sleeve", "Season", "Occasion", "Model"];

function Panel({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group/p border-b border-varkaya-dark/15">
      <summary className="flex items-center justify-between py-4 text-sm font-medium text-varkaya-dark cursor-pointer list-none">{title}<ChevronDown size={16} strokeWidth={1.5} className="transition-transform group-open/p:rotate-180" /></summary>
      <div className="pb-5 text-sm text-varkaya-text leading-relaxed">{children}</div>
    </details>
  );
}

export function ProductDetails({ product, tryOn, freeAbove, estimatedDays, chart, lowerBody }: { product: Product; tryOn: boolean; freeAbove: number | null; estimatedDays: string | null; chart: string[][]; lowerBody: boolean }) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const { variants } = product;
  const info = productInfo(product.description);
  const garment = garmentTable(info);
  const facts = DETAILS.filter((f) => info.facts[f]);

  const sizes = [...new Set(variants.flatMap((v) => v.size ?? []))].sort(bySize);
  const colors = [...new Map(variants.flatMap((v) => (v.color ? [[v.color, v.colorHex] as const] : []))).entries()];

  const [imageIndex, setImageIndex] = useState(0);
  const [color, setColor] = useState<string | null>(colors.length === 1 ? colors[0][0] : null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [help, setHelp] = useState<"finder" | "garment" | null>(null);
  const [error, setError] = useState("");

  const complete = (!sizes.length || !!size) && (!colors.length || !!color);
  const variant = complete ? variants.find((v) => (!sizes.length || v.size === size) && (!colors.length || v.color === color)) : undefined;
  const soldOut = complete ? !variant?.stock : !variants.some((v) => v.stock > 0);
  const inStock = (match: { size?: string; color?: string }) =>
    variants.some((v) => v.stock > 0 && (!match.size || v.size === match.size) && (!match.color || v.color === match.color));

  const soon = isComingSoon(product);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const wishlisted = has(product.id);
  const mainImage = product.images[imageIndex];
  const code = variant?.sku || product.sku;

  function addToBag() {
    if (colors.length && !color) return setError("Please choose a colour");
    if (sizes.length && !size) return setError("Please choose a size");
    if (!variant?.stock) return setError("This combination is sold out");
    setError("");
    addItem(cartItem(product, variant));
  }

  function chooseSize(s: string) {
    const match = sizes.find((x) => x.toUpperCase() === s.toUpperCase());
    if (!match || !inStock({ size: match, color: color ?? undefined })) return setError(`Size ${s} is sold out${color ? ` in ${color}` : ""}`);
    setSize(match);
    setError("");
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-8 md:gap-14 items-start">
      <div className="min-w-0 md:sticky md:top-24">
        <div className="aspect-[3/4] bg-varkaya-gold/15 overflow-hidden mb-3">
          {mainImage ? <img src={imageUrl(mainImage.url, 1400)} alt={mainImage.alt || product.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-varkaya-text-light text-sm">Photo coming soon</div>}
        </div>
        {product.images.length > 1 && (
          <div className="grid grid-cols-6 gap-2">
            {product.images.map((img, i) => (
              <button key={img.id} onClick={() => setImageIndex(i)} aria-label={`Show picture ${i + 1}`} aria-current={i === imageIndex} className={`aspect-[3/4] bg-varkaya-gold/15 overflow-hidden ${i === imageIndex ? "ring-1 ring-varkaya-dark ring-offset-2" : "hover:opacity-80"}`}>
                <img src={imageUrl(img.url, 200)} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-w-0">
        <h1 className="font-heading text-4xl sm:text-5xl font-light mb-3 text-balance">{product.name}</h1>
        <div className="flex items-baseline flex-wrap gap-3 mb-6">
          <span className="text-xl text-varkaya-dark">{formatPrice(product.price)}</span>
          {discount && <><span className="text-varkaya-text-light line-through">{formatPrice(product.compareAtPrice!)}</span><span className="text-sm text-varkaya-green font-medium">{discount}% off</span></>}
        </div>
        {info.text && <p className="text-varkaya-text leading-relaxed whitespace-pre-line mb-8">{info.text}</p>}

        {colors.length > 0 && (
          <fieldset className="mb-6">
            <legend className="text-sm font-medium text-varkaya-dark mb-3">Colour{color && `: ${color}`}</legend>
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
            <legend className="text-sm font-medium text-varkaya-dark mb-3">Size{size && `: ${size}`}</legend>
            <div className="flex gap-2 flex-wrap">
              {sizes.map((s) => {
                const available = inStock({ size: s, color: color ?? undefined });
                return (
                  <button key={s} onClick={() => { setSize(s); setError(""); }} disabled={!available} aria-pressed={size === s}
                    className={`min-w-12 px-4 py-3 text-sm border ${size === s ? "bg-varkaya-dark text-white border-varkaya-dark" : available ? "border-varkaya-dark/25 hover:border-varkaya-dark" : "border-varkaya-dark/10 text-varkaya-text-light/60 line-through cursor-not-allowed"}`}>{s}</button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm mb-6">
          {sizes.length > 1 && chart.length > 1 && <button onClick={() => setHelp(help === "finder" ? null : "finder")} aria-expanded={help === "finder"} className="underline underline-offset-4 py-1.5">Find your size</button>}
          {garment.length > 0 && <button onClick={() => setHelp(help === "garment" ? null : "garment")} aria-expanded={help === "garment"} className="underline underline-offset-4 py-1.5">Garment measurements</button>}
          <Link href="/size-guide" className="underline underline-offset-4 py-1.5">Size guide</Link>
        </div>
        {help === "finder" && <div className="mb-6"><SizeFinder chart={chart} offered={sizes} parts={lowerBody ? ["Waist", "Hips"] : ["Bust", "Waist", "Hips"]} fit={info.facts.Fit} onChoose={chooseSize} /></div>}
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

        {soon && <p className="text-sm text-varkaya-text mb-4">This piece is not for sale yet, and the photos are examples of the style. <Link href="/#newsletter" className="underline underline-offset-4">Tell me when it arrives</Link></p>}
        <div className="flex gap-3 mb-6">
          <button onClick={addToBag} disabled={soldOut} className="btn-primary flex-1">{soon ? "Coming soon" : soldOut ? "Sold out" : "Add to bag"}</button>
          <button onClick={() => toggle(product.id)} aria-pressed={wishlisted} aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} className="w-12 flex items-center justify-center border border-varkaya-dark/25 text-varkaya-dark hover:border-varkaya-dark"><Heart size={19} strokeWidth={1.5} fill={wishlisted ? "currentColor" : "none"} /></button>
        </div>

        {isMadeToMeasure(info) && (
          <div className="p-5 bg-varkaya-gold/10 mb-6 text-sm">
            <p className="text-varkaya-dark font-medium mb-1">Also made to your measurements</p>
            <p className="text-varkaya-text mb-3">Tell us your measurements and wishes. You get a quotation first, and pay a 50% advance only after you approve it.</p>
            <Link href={`/custom-tailoring?piece=${encodeURIComponent(product.name)}#request`} className="underline underline-offset-4 text-varkaya-dark">Ask for a custom piece</Link>
          </div>
        )}

        <ul className="space-y-2.5 text-sm text-varkaya-text mb-6">
          <li className="flex items-start gap-3"><Truck size={17} strokeWidth={1.5} className="flex-shrink-0 mt-0.5" />{freeAbove === null ? "Delivery across Pakistan" : freeAbove === 0 ? "Free delivery across Pakistan" : `Free delivery on orders over ${formatPrice(freeAbove)}`}{estimatedDays && `, usually ${estimatedDays}`}</li>
          <li className="flex items-start gap-3"><RotateCcw size={17} strokeWidth={1.5} className="flex-shrink-0 mt-0.5" /><Link href="/refund" className="hover:underline underline-offset-4">{discount ? "Sale pieces can be returned when they are faulty" : "Returns within 7 days"}</Link></li>
        </ul>

        {tryOn && <TryOn productId={product.id} />}

        <div className="border-t border-varkaya-dark/15">
          {(facts.length > 0 || code) && (
            <Panel title="Details and fit" open>
              <dl className="space-y-2">
                {facts.map((f) => <div key={f} className="grid grid-cols-[110px_1fr] gap-3"><dt className="text-varkaya-text-light">{f}</dt><dd>{info.facts[f]}</dd></div>)}
                {code && <div className="grid grid-cols-[110px_1fr] gap-3"><dt className="text-varkaya-text-light">Product code</dt><dd>{code}</dd></div>}
              </dl>
            </Panel>
          )}
          {info.facts.Care && <Panel title="Care">{info.facts.Care}</Panel>}
          <Panel title="Delivery and returns">
            {info.facts.Dispatch && <p className="mb-2">Leaves us: {info.facts.Dispatch}</p>}
            <p>We deliver across Pakistan. The options and prices are shown at checkout before you pay. See <Link href="/shipping" className="underline">shipping</Link> and <Link href="/refund" className="underline">returns and exchanges</Link>.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
