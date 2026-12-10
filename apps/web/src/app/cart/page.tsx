"use client";

export const dynamic = "force-dynamic";

import { useCart } from "@/lib/cart-context";
import Link from "next/link";

export default function CartPage() {
  const { items, removeItem, updateQuantity, subtotal, itemCount } = useCart();

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-8 py-24 text-center">
        <div className="text-6xl mb-4 opacity-20">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mx-auto text-varkaya-dark"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
        </div>
        <h1 className="font-heading text-3xl font-light text-varkaya-dark mb-3">Your cart is empty</h1>
        <p className="text-sm text-varkaya-text-light mb-8">Discover our latest collections and add items to your cart.</p>
        <Link href="/products" className="inline-block px-8 py-3 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 transition-opacity">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      <h1 className="font-heading text-3xl font-light text-varkaya-dark mb-8">
        Shopping Cart <span className="text-base text-varkaya-text-light font-body">({itemCount} items)</span>
      </h1>

      <div className="grid grid-cols-3 gap-12">
        <div className="col-span-2 space-y-0 divide-y divide-gray-100">
          {items.map((item) => (
            <div key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-6 py-6 first:pt-0">
              <Link href={`/products/${item.slug}`} className="w-24 h-32 bg-gray-100 flex-shrink-0 overflow-hidden">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No image</div>
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <div>
                    <Link href={`/products/${item.slug}`} className="text-sm font-medium text-varkaya-dark hover:text-varkaya-primary">
                      {item.name}
                    </Link>
                    {item.designer && <p className="text-xs text-varkaya-text-light mt-0.5">{item.designer}</p>}
                    <div className="flex gap-3 mt-1 text-xs text-varkaya-text-light">
                      {item.size && <span>Size: {item.size}</span>}
                      {item.color && <span>Color: {item.color}</span>}
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-varkaya-dark whitespace-nowrap">
                    Rs. {(item.price * item.quantity).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center border border-gray-200">
                    <button
                      onClick={() => updateQuantity(item.productId, item.quantity - 1, item.size, item.color)}
                      className="w-8 h-8 flex items-center justify-center text-sm hover:bg-gray-50"
                    >
                      -
                    </button>
                    <span className="w-10 h-8 flex items-center justify-center text-sm border-x border-gray-200">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.productId, item.quantity + 1, item.size, item.color)}
                      className="w-8 h-8 flex items-center justify-center text-sm hover:bg-gray-50"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(item.productId, item.size, item.color)}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div>
          <div className="bg-white border border-gray-100 p-6">
            <h2 className="text-xs font-semibold tracking-wider uppercase text-varkaya-text-light mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-varkaya-text-light">Subtotal</span>
                <span className="font-medium">Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-varkaya-text-light">Shipping</span>
                <span className="text-varkaya-green text-xs">Calculated at checkout</span>
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between font-semibold">
                <span>Total</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
            </div>
            <Link
              href="/checkout"
              className="block w-full mt-6 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold text-center hover:opacity-90 transition-opacity"
            >
              Proceed to Checkout
            </Link>
            <Link href="/products" className="block text-center mt-3 text-xs text-varkaya-primary hover:underline">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
