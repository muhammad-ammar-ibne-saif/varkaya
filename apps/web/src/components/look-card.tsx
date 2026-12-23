"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart-context";
import { formatPrice, imageUrl } from "@/lib/format";
import { bySize, cartItem, Product } from "@/lib/product";
import { useToast } from "./toast";

/** Pieces that are worn together. Each one needs a size, then they go into the bag one by one or all at once. */
export function LookPieces({ pieces }: { pieces: Product[] }) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const options = (p: Product) => p.variants.filter((v) => v.stock > 0).sort((a, b) => (a.color ?? "").localeCompare(b.color ?? "") || bySize(a.size ?? "", b.size ?? ""));
  // A piece in one size and colour needs no choice.
  const variantOf = (p: Product) => { const o = options(p); return o.length === 1 ? o[0] : o.find((v) => v.id === chosen[p.id]); };
  const available = pieces.filter((p) => options(p).length > 0);

  function add(list: Product[]) {
    const missing = list.filter((p) => !variantOf(p));
    if (missing.length) return toast(`Please choose a size for ${missing.map((p) => p.name).join(" and ")}`, "error");
    for (const p of list) addItem(cartItem(p, variantOf(p)!));
  }

  return (
    <div>
      <ul className="divide-y divide-varkaya-dark/10 border-y border-varkaya-dark/10">
        {pieces.map((p) => {
          const list = options(p);
          return (
            <li key={p.id} className="flex items-center gap-4 py-3">
              <Link href={`/products/${p.slug}`} className="w-14 h-[74px] flex-shrink-0 bg-varkaya-gold/15 overflow-hidden" tabIndex={-1} aria-hidden="true">{p.images[0] && <img src={imageUrl(p.images[0].url, 200)} alt="" loading="lazy" className="w-full h-full object-cover" />}</Link>
              <div className="flex-1 min-w-0">
                <Link href={`/products/${p.slug}`} className="text-sm text-varkaya-dark hover:underline underline-offset-4 line-clamp-1">{p.name}</Link>
                <p className="text-sm text-varkaya-text-light">{formatPrice(p.price)}</p>
              </div>
              {list.length === 0 ? <span className="text-xs text-varkaya-text-light">Sold out</span> : (
                <>
                  {list.length > 1 && (
                    <select aria-label={`Size of ${p.name}`} value={chosen[p.id] ?? ""} onChange={(e) => setChosen({ ...chosen, [p.id]: e.target.value })} className="border border-varkaya-dark/20 bg-white px-2 py-2.5 text-sm max-w-[110px]">
                      <option value="">Size</option>
                      {list.map((v) => <option key={v.id} value={v.id}>{[v.size, v.color].filter(Boolean).join(", ") || "One size"}</option>)}
                    </select>
                  )}
                  <button onClick={() => add([p])} aria-label={`Add ${p.name} to bag`} className="text-sm underline underline-offset-4 py-2">Add</button>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {available.length > 1 && <button onClick={() => add(available)} className="btn-primary w-full mt-5">Add the look, {formatPrice(available.reduce((sum, p) => sum + Number(p.price), 0))}</button>}
    </div>
  );
}
