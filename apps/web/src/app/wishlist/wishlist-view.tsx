"use client";

import Link from "next/link";
import { useRef } from "react";
import { Giant } from "@/components/stage";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth-context";
import { request } from "@/lib/client-api";
import { formatPrice, imageUrl } from "@/lib/format";
import { cartItem, isComingSoon, isSoldOut, type Product, sizesIn } from "@/lib/product";
import { blockOf, isCutout, picturesOf } from "@/lib/standard-clothes";
import type { ProductSummary } from "@/lib/types";
import { useAddToCart } from "@/lib/use-add-to-cart";
import { useWishlist } from "@/lib/wishlist-context";

/** Saved pieces, hanging side by side on a rail. */
export function WishlistView() {
  const { customer, loading: authLoading } = useAuth();
  const { products, loading, error } = useWishlist();

  let content;
  if (!authLoading && !customer) content = <Message text="Sign in to save the pieces you love." href="/login?next=/wishlist" action="Sign in" />;
  else if (error) content = <p role="alert" className="text-lg">{error}</p>;
  else if (authLoading || loading) content = <p className="text-lg">Loading…</p>;
  else if (products.length === 0) content = <Message text="Press the heart on a piece to keep it here." href="/products" action="Shop all" />;
  else {
    content = (
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-9 -mx-5 sm:-mx-8 lg:-mx-12">
        {products.map((p) => <Hanger key={p.id} product={p} />)}
      </ul>
    );
  }

  return (
    <div data-under-header="light" className="bg-block-sky text-varkaya-dark min-h-[620px] overflow-hidden">
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-[calc(var(--header-h)+1rem)] lg:pt-[calc(var(--header-h)+1.5rem)] pb-14 lg:pb-24">
        <div className="-ml-1 lg:-ml-3 mb-9 lg:mb-14"><Giant max={230}>Saved for later</Giant></div>
        {content}
      </div>
    </div>
  );
}

function Hanger({ product }: { product: ProductSummary }) {
  const { toggle } = useWishlist();
  const { add, added } = useAddToCart();
  const { toast } = useToast();
  const item = useRef<HTMLLIElement>(null);
  const url = picturesOf(product)[0];
  const cut = !!url && isCutout(url);
  const ready = !isComingSoon(product) && !isSoldOut(product);

  /** One size can be added at once. Otherwise the product page asks which one. */
  async function put() {
    try {
      const full = await request<Product>(`/api/products/${encodeURIComponent(product.slug)}`);
      const variants = sizesIn(full, null);
      if (variants.length === 1) return void add([cartItem(full, variants[0])], item.current);
      window.location.assign(`/products/${product.slug}`);
    } catch {
      toast("This did not work. Please try again.", "error");
    }
  }

  return (
    <li ref={item} className="relative flex flex-col text-center px-2">
      <span aria-hidden="true" className="absolute inset-x-0 top-[5px] h-[3px] lg:h-[5px] bg-varkaya-dark" />
      <Link href={`/products/${product.slug}`} tabIndex={-1} aria-hidden="true" className={`relative block h-[230px] lg:h-[352px] ${cut ? "" : "mt-6 mx-3"}`} style={cut ? undefined : { background: blockOf(product) }}>
        {url && <img src={imageUrl(url, 600)} alt="" className={`absolute inset-0 w-full h-full ${cut ? "object-contain object-top drop-shadow-[12px_16px_14px_rgba(23,24,26,.3)]" : "object-cover"}`} />}
      </Link>
      <p className="mt-3 mb-3.5 lg:text-lg leading-snug flex-1"><Link href={`/products/${product.slug}`} className="font-medium hover:underline underline-offset-4">{product.name}</Link><br />{formatPrice(product.price)}</p>
      <button type="button" onClick={put} disabled={!ready} className="min-h-[50px] bg-varkaya-primary text-white font-medium hover:opacity-90 disabled:bg-varkaya-dark/15 disabled:text-varkaya-dark">{added ? "Added to cart" : ready ? "Add to cart" : isComingSoon(product) ? "Coming soon" : "Sold out"}</button>
      <button type="button" onClick={() => toggle(product.id)} aria-label={`Remove ${product.name}`} className="min-h-11 underline underline-offset-4">Remove</button>
    </li>
  );
}

function Message({ text, href, action }: { text: string; href: string; action: string }) {
  return <div><p className="text-[19px] mb-6">{text}</p><Link href={href} className="btn-primary min-w-[220px]">{action}</Link></div>;
}
