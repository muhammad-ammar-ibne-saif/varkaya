import type { CartItem } from "./cart-context";
import type { ProductFacts } from "./product-info";
import { picturesOf } from "./standard-clothes";
import type { ProductSummary } from "./types";

/** Announced, but without any sizes yet, so nobody can order it. */
export const isComingSoon = (p: { variants?: unknown[] }) => p.variants?.length === 0;

// An older API does not send the stock, so only a known empty stock counts as sold out.
export const isSoldOut = (p: ProductSummary) => !!p.variants && p.variants.every((v) => v.stock === 0);

export interface Product extends ProductFacts {
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  description: string | null;
  price: number | string;
  compareAtPrice: number | string | null;
  aiTryOnEnabled: boolean;
  madeToMeasure?: boolean;
  /** Measurements of the finished piece: headings, then one row per size. */
  garmentTable?: string[][] | null;
  images: { id: string; url: string; alt: string | null }[];
  category: { name: string; slug: string; parentId?: string | null } | null;
  variants: Variant[];
}
export interface Variant { id: string; size: string | null; color: string | null; colorHex: string | null; stock: number; sku?: string | null }

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "XXXL", "4XL"];

export function bySize(a: string, b: string) {
  const [x, y] = [SIZE_ORDER.indexOf(a.toUpperCase()), SIZE_ORDER.indexOf(b.toUpperCase())];
  return x >= 0 && y >= 0 ? x - y : a.localeCompare(b, "en", { numeric: true });
}

export function cartItem(product: Product, variant: Variant): Omit<CartItem, "quantity"> {
  return {
    productId: product.id, variantId: variant.id, name: product.name, slug: product.slug, price: Number(product.price),
    image: picturesOf(product, variant.color)[0] ?? "", size: variant.size ?? undefined, color: variant.color ?? undefined,
  };
}

/** What can be ordered in a colour, by size. A product without colours comes in the one that is shown. */
export function sizesIn(product: Product, colour: string | null): Variant[] {
  return product.variants
    .filter((v) => v.stock > 0 && (!colour || !v.color || v.color.toLowerCase() === colour.toLowerCase()))
    .sort((a, b) => bySize(a.size ?? "", b.size ?? ""));
}
