"use client";

import { useCart } from "@/lib/cart-context";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

function MiniCartPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, removeItem, updateQuantity, subtotal, itemCount } = useCart();

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/40 z-[60] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
      />

      <div
        className={`fixed top-0 right-0 h-full w-[400px] max-w-[90vw] bg-white z-[70] shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-heading text-lg font-light text-varkaya-dark">
            Cart <span className="text-sm text-gray-400 font-body">({itemCount})</span>
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-gray-200 mb-4"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
              <p className="text-sm text-gray-400 mb-1">Your cart is empty</p>
              <button onClick={onClose} className="text-xs text-varkaya-primary hover:underline mt-2">Continue shopping</button>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {items.map((item) => (
                <div key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-4 px-6 py-4">
                  <Link href={`/products/${item.slug}`} onClick={onClose} className="w-16 h-20 bg-gray-100 flex-shrink-0 overflow-hidden">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300 text-[10px]">No img</div>
                    )}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.slug}`} onClick={onClose} className="text-sm font-medium text-varkaya-dark hover:text-varkaya-primary block truncate">
                      {item.name}
                    </Link>
                    <div className="flex gap-2 mt-0.5 text-[10px] text-gray-400 flex-wrap">
                      {item.size && <span>Size: {item.size}</span>}
                      {item.color && <span>Color: {item.color}</span>}
                    </div>
                    {item.customSize && <div className="text-[9px] text-varkaya-primary mt-0.5 truncate" title={item.customSize}>Custom measurements</div>}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-gray-200 rounded">
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity - 1, item.size, item.color)}
                          className="w-7 h-7 flex items-center justify-center text-xs hover:bg-gray-50"
                        >-</button>
                        <span className="w-8 h-7 flex items-center justify-center text-xs border-x border-gray-200">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity + 1, item.size, item.color)}
                          className="w-7 h-7 flex items-center justify-center text-xs hover:bg-gray-50"
                        >+</button>
                      </div>
                      <span className="text-sm font-semibold text-varkaya-dark">Rs. {(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => removeItem(item.productId, item.size, item.color)}
                    className="p-1 self-start hover:bg-red-50 rounded transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-300 hover:text-red-400"><path d="M18 6L6 18M6 6l12 12"/></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-gray-100 px-6 py-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-semibold text-varkaya-dark">Rs. {subtotal.toLocaleString()}</span>
            </div>
            <p className="text-[10px] text-gray-400">Shipping & taxes calculated at checkout</p>
            <Link
              href="/checkout"
              onClick={onClose}
              className="block w-full py-3 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold text-center hover:opacity-90 transition-opacity"
            >
              Checkout
            </Link>
            <Link
              href="/cart"
              onClick={onClose}
              className="block w-full py-2.5 border border-gray-200 text-xs tracking-[0.1em] uppercase text-varkaya-dark text-center hover:bg-gray-50 transition-colors"
            >
              View Cart
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

export function MiniCart({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!mounted) return null;

  return createPortal(
    <MiniCartPanel open={open} onClose={onClose} />,
    document.body
  );
}
