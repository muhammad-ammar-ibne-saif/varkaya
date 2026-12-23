import { isSoldOut } from "./product";
import { list, productInfo } from "./product-info";
import type { Category, ProductSummary } from "./types";

// Words that only connect others.
const FILLER = new Set("a an and the in for with to of on my me some something anything wear wearing outfit piece show find i want need looking women woman ladies size rs pkr rupees that is are".split(" "));
const SAME: Record<string, string> = { pant: "trouser", tee: "top", tshirt: "top", jacket: "blazer", overcoat: "coat", presentation: "work", office: "work", interview: "work", meeting: "work", college: "university", campus: "university", party: "evening", dinner: "evening", hot: "summer", cold: "winter", warm: "winter", autumn: "fall", grey: "gray", short: "half", long: "full", loose: "relaxed", scarve: "scarf" };
const COLORS = new Set("red blue green black white pink yellow maroon gold beige brown navy cream orange purple gray charcoal ivory taupe camel".split(" "));
// Naming one of these is a wish that has to be met, unlike a season or a mood.
const KINDS = new Set("trouser skirt shirt polo top blouse blazer coat tie scarf bottom tailoring accessorie".split(" "));

const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => {
  const single = w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
  return SAME[single] ?? single;
});

export interface Understood { colors: string[]; size?: string; min?: number; max?: number }

function understand(query: string) {
  const price = (pattern: RegExp) => Number(query.match(pattern)?.[1]?.replace(/,/g, "")) || undefined;
  const MAX = /\b(?:under|below|less than|up to|max)\s+(?:rs\.?\s*|pkr\s*)?([\d,]+)/i;
  const MIN = /\b(?:over|above|more than|from)\s+(?:rs\.?\s*|pkr\s*)?([\d,]+)/i;
  const SIZE = /\bsize\s+(xxs|xs|s|m|l|xl|xxl|3xl|4xl)\b/i;
  const all = words(query.replace(MAX, " ").replace(MIN, " ").replace(SIZE, " ")).filter((w) => !FILLER.has(w));
  return {
    max: price(MAX), min: price(MIN), size: query.match(SIZE)?.[1].toUpperCase(),
    colors: all.filter((w) => COLORS.has(w)), kinds: all.filter((w) => KINDS.has(w)), rest: all.filter((w) => !COLORS.has(w) && !KINDS.has(w)),
  };
}

function match(query: string, products: ProductSummary[], categories: Category[]): ProductSummary[] {
  const { max, min, size, colors, kinds, rest } = understand(query);
  const scored = products.flatMap((p) => {
    const variants = (p.variants ?? []).filter((v) => v.stock !== 0 && (!size || v.size?.toUpperCase() === size) && (!colors.length || colors.some((c) => words(v.color ?? "").includes(c))));
    // Colour, size, price and stock are never guessed: what does not meet them is not shown.
    if (isSoldOut(p) || ((size || colors.length > 0) && variants.length === 0) || (max && Number(p.price) > max) || (min && Number(p.price) < min)) return [];
    const category = categories.find((c) => c.slug === p.category?.slug);
    const parent = categories.find((c) => c.id === category?.parentId);
    const type = new Set(words(`${p.name} ${category?.name ?? ""} ${parent?.name ?? ""}`));
    if (!kinds.every((k) => type.has(k))) return [];
    const { text, facts } = productInfo(p.description);
    const about = new Set(words(["Fabric", "Fit", "Sleeve", "Season", "Occasion"].map((f) => facts[f as keyof typeof facts] ?? "").join(" ")));
    const prose = new Set(words(text));
    const hits = rest.filter((w) => type.has(w) || about.has(w) || prose.has(w)).length;
    return [{ p, hits }];
  });
  const best = Math.max(0, ...scored.map((s) => s.hits));
  // Without a type, colour, size or price, at least one of the other words has to match.
  if (best === 0 && rest.length > 0 && !kinds.length && !colors.length && !size && !max && !min) return [];
  return scored.filter((s) => s.hits === best).map((s) => s.p);
}

/** Finds products from an everyday sentence, such as "black trousers under 7000" or "something to wear with a white shirt". */
export function searchProducts(query: string, products: ProductSummary[], categories: Category[]): { products: ProductSummary[]; understood: Understood } {
  const { colors, size, min, max } = understand(query);
  const understood = { colors, size, min, max };
  const partner = query.match(/\b(?:wear|goes?|going|match(?:es|ing)?|pair|style)\s+(?:it\s+)?with\s+(.+)/i)?.[1];
  if (!partner) return { products: match(query, products, categories), understood };

  // The piece they own does not have to be in stock, or even in that colour.
  const kinds = understand(partner).kinds;
  const owned = products.filter((p) => kinds.length > 0 && kinds.every((k) => words(`${p.name} ${p.category?.name ?? ""}`).includes(k)));
  const wanted = new Set(owned.flatMap((p) => list(productInfo(p.description).facts["Goes with"])));
  const chosen = products.filter((p) => !owned.includes(p) && !isSoldOut(p) && (wanted.has(p.slug) || list(productInfo(p.description).facts["Goes with"]).some((s) => owned.some((o) => o.slug === s))));
  if (chosen.length) return { products: chosen, understood: { colors: [] } };
  const top = (slug?: string) => { const c = categories.find((x) => x.slug === slug); return c?.parentId ?? c?.id; };
  const same = new Set(owned.map((p) => top(p.category?.slug)));
  return { products: owned.length ? products.filter((p) => !isSoldOut(p) && !same.has(top(p.category?.slug))) : [], understood: { colors: [] } };
}
