"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { cartIssue, CartItem, itemKey, MAX_QUANTITY, useCart } from "@/lib/cart-context";
import { formatPrice, imageUrl } from "@/lib/format";

/** Size, colour and custom measurements of a cart or order line. */
export function ItemOptions({ item }: { item: { size?: string | null; color?: string | null; customSize?: string | null } }) {
  return (
    <div className="text-xs text-varkaya-text-light mt-0.5 space-y-0.5">
      {(item.size || item.color) && <div>{[item.size && `Size: ${item.size}`, item.color && `Colour: ${item.color}`].filter(Boolean).join(" · ")}</div>}
      {item.customSize && <div className="text-varkaya-primary break-words">{item.customSize}</div>}
    </div>
  );
}

export function CartLine({ item, onNavigate }: { item: CartItem; onNavigate?: () => void }) {
  const { removeItem, updateQuantity } = useCart();
  const key = itemKey(item);
  const issue = cartIssue(item);
  const image = imageUrl(item.image, 200);
  const href = `/products/${item.slug}`;

  return (
    <div className="flex gap-4 py-4">
      <Link href={href} onClick={onNavigate} className="w-20 h-28 bg-gray-100 flex-shrink-0 overflow-hidden" tabIndex={-1} aria-hidden="true">
        {image && <img src={image} alt="" className="w-full h-full object-cover" />}
      </Link>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex justify-between items-start gap-3">
          <Link href={href} onClick={onNavigate} className="text-sm font-medium text-varkaya-dark hover:text-varkaya-primary line-clamp-2">{item.name}</Link>
          <span className="text-sm font-semibold text-varkaya-dark whitespace-nowrap">{formatPrice(item.price * item.quantity)}</span>
        </div>
        <ItemOptions item={item} />
        {issue && <p role="alert" className="text-xs text-red-600 mt-1">{issue}</p>}
        <div className="flex items-center justify-between mt-auto pt-3">
          <div className="flex items-center border border-gray-200">
            <button onClick={() => updateQuantity(key, item.quantity - 1)} aria-label={item.quantity === 1 ? `Remove ${item.name}` : `One less ${item.name}`} className="w-9 h-9 flex items-center justify-center hover:bg-gray-50"><Minus size={14} /></button>
            <span className="w-9 text-center text-sm" aria-live="polite">{item.quantity}</span>
            <button onClick={() => updateQuantity(key, item.quantity + 1)} disabled={item.quantity >= MAX_QUANTITY} aria-label={`One more ${item.name}`} className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 disabled:opacity-30"><Plus size={14} /></button>
          </div>
          <button onClick={() => removeItem(key)} className="text-xs text-red-600 hover:underline py-2">Remove</button>
        </div>
      </div>
    </div>
  );
}
