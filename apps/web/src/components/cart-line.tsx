"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { cartIssue, CartItem, itemKey, MAX_QUANTITY, useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";
import { ProductThumb } from "./product-picture";

/** Size, colour and custom measurements of a cart or order line. */
export function ItemOptions({ item }: { item: { size?: string | null; color?: string | null; customSize?: string | null } }) {
  return (
    <div className="leading-snug">
      {(item.size || item.color) && <p>{[item.color, item.size && `Size ${item.size}`].filter(Boolean).join(", ")}</p>}
      {item.customSize && <p className="break-words">{item.customSize}</p>}
    </div>
  );
}

/** One line of the cart. It is larger on the cart page than in the panel at the side. */
export function CartLine({ item, large, onNavigate }: { item: CartItem; large?: boolean; onNavigate?: () => void }) {
  const { removeItem, updateQuantity } = useCart();
  const key = itemKey(item);
  const issue = cartIssue(item);
  const href = `/products/${item.slug}`;

  return (
    <div className={`grid gap-4 py-4 ${large ? "grid-cols-[104px_1fr] lg:grid-cols-[200px_1fr] lg:gap-8 lg:py-7" : "grid-cols-[88px_1fr]"}`}>
      <Link href={href} onClick={onNavigate} tabIndex={-1} aria-hidden="true"><ProductThumb product={{ slug: item.slug, images: [{ url: item.image }] }} colour={item.color} className={large ? "h-[138px] lg:h-[250px]" : "h-[118px]"} /></Link>
      <div className="flex flex-col justify-between min-w-0">
        <div>
          <div className={`flex justify-between items-start gap-3 font-medium ${large ? "text-lg lg:text-[26px] leading-[1.2] tracking-[-0.02em]" : "leading-snug"}`}>
            <Link href={href} onClick={onNavigate} className="hover:underline underline-offset-4 min-w-0">{item.name}</Link>
            <span className="whitespace-nowrap tabular-nums">{formatPrice(item.price * item.quantity)}</span>
          </div>
          <div className={large ? "mt-1 lg:mt-2 lg:text-lg" : "mt-0.5"}><ItemOptions item={item} /></div>
          {issue && <p role="alert" className="text-red-700 mt-1">{issue}</p>}
        </div>
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center border border-varkaya-dark">
            <button type="button" onClick={() => updateQuantity(key, item.quantity - 1)} aria-label={item.quantity === 1 ? `Remove ${item.name}` : `One less ${item.name}`} className="w-11 h-11 flex items-center justify-center hover:bg-black/5"><Minus size={18} strokeWidth={1.5} /></button>
            <span className="min-w-7 text-center text-lg tabular-nums" aria-live="polite">{item.quantity}</span>
            <button type="button" onClick={() => updateQuantity(key, item.quantity + 1)} disabled={item.quantity >= MAX_QUANTITY} aria-label={`One more ${item.name}`} className="w-11 h-11 flex items-center justify-center hover:bg-black/5 disabled:opacity-40"><Plus size={18} strokeWidth={1.5} /></button>
          </div>
          <button type="button" onClick={() => removeItem(key)} aria-label={`Remove ${item.name}`} className="min-h-11 underline underline-offset-4">Remove</button>
        </div>
      </div>
    </div>
  );
}
