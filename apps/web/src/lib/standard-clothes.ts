import type { ProductSummary } from "./types";

/**
 * Pictures of our own 3D models, shown until there are photographs of a product.
 * A cut-out has no background, so it can stand on any colour.
 */
export interface Piece { slug: string; colour: string; hex: string; block: string }

export const BLOCKS = { sky: "#9DB4C4", clay: "#C8A98A", stone: "#C9BFB0", sage: "#8C9A8E", slate: "#7D8F9C", chalk: "#DAD4CA", bark: "#3A231C", night: "#1B1213", oxblood: "#5A0F14", steel: "#55748B" };

const piece = (slug: string, colour: string, hex: string, block: keyof typeof BLOCKS): Piece => ({ slug, colour, hex, block: BLOCKS[block] });

/** The key is also the name of the picture in /images/pieces. */
export const PIECES: Record<string, Piece> = {
  "line-shirt-white": piece("line-shirt", "White", "#FFFFFF", "sky"),
  "line-shirt-pale-stripe": piece("line-shirt", "Pale stripe", "#C9D6E2", "clay"),
  "line-shirt-sand": piece("line-shirt", "Sand", "#E6DAC5", "sage"),
  "line-shirt-oxblood": piece("line-shirt", "Oxblood", "#671A20", "stone"),
  "line-shirt-ink": piece("line-shirt", "Ink", "#33373D", "clay"),
  "wrap-blouse-cream": piece("wrap-blouse", "Cream", "#EFE7D8", "oxblood"),
  "ruffle-blouse-oxblood": piece("ruffle-blouse", "Oxblood", "#5C1219", "stone"),
  "oversized-shirt-brown": piece("oversized-shirt", "Brown", "#4A2F26", "sky"),
  "draped-top-sky": piece("draped-top", "Sky", "#8FB2CC", "bark"),
  "draped-top-black": piece("draped-top", "Black", "#1D1E21", "clay"),
  "cap-sleeve-knit-cream": piece("cap-sleeve-knit", "Cream", "#EFE6D2", "slate"),
  "straight-trouser-ink": piece("straight-trouser", "Ink", "#33373D", "stone"),
  "straight-trouser-grey": piece("straight-trouser", "Grey", "#8B8F93", "oxblood"),
  "wide-leg-trouser-stone": piece("wide-leg-trouser", "Stone", "#CFC4B4", "bark"),
  "wide-leg-trouser-taupe": piece("wide-leg-trouser", "Taupe", "#8A7764", "sky"),
  "wide-leg-trouser-chocolate": piece("wide-leg-trouser", "Chocolate", "#2E1C1A", "stone"),
  "pinstripe-skirt-navy": piece("pinstripe-skirt", "Navy", "#232733", "clay"),
  "long-skirt-black": piece("long-skirt", "Black", "#1D1E21", "sky"),
  "scarf-oxblood": piece("scarf", "Oxblood", "#5C1219", "chalk"),
  "tie-oxblood": piece("tie", "Oxblood", "#5C1219", "chalk"),
};

export const cutout = (key: string) => `/images/pieces/${key}.webp`;
export const worn = (key: string) => `/images/pieces/${key}-worn.webp`;

const same = (a?: string | null, b?: string | null) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

/** The model of a product, in the given colour when there is one. */
export function pieceOf(slug: string, colour?: string | null): string | null {
  const keys = Object.keys(PIECES).filter((k) => PIECES[k].slug === slug);
  return keys.find((k) => same(PIECES[k].colour, colour)) ?? keys[0] ?? null;
}

/** Pictures without a background: our models, and uploads whose address ends with "#cutout". */
export const isCutout = (url: string) => url.startsWith("/images/pieces/") || url.endsWith("#cutout");

// Our own pictures, and the drawings of an earlier design, can be saved with a product. They are no photographs.
const isStandard = (url: string) => url.startsWith("/images/products/drawn/") || url.startsWith("/images/pieces/");

/** The photographs of a product, or our models until it has some. */
export function picturesOf(product: { slug: string; images: { url: string }[] }, colour?: string | null): string[] {
  const own = product.images.map((i) => i.url).filter((url) => url && !isStandard(url));
  if (own.length) return own;
  const key = pieceOf(product.slug, colour);
  return key ? [cutout(key), worn(key)] : product.images.map((i) => i.url).filter(Boolean);
}

/** The colour behind a product. It always stays the same for the same product. */
export function blockOf(product: Pick<ProductSummary, "slug">, colour?: string | null): string {
  const key = pieceOf(product.slug, colour);
  if (key) return PIECES[key].block;
  const all = Object.values(BLOCKS).slice(0, 6);
  return all[[...product.slug].reduce((sum, c) => sum + c.charCodeAt(0), 0) % all.length];
}

/** White words on a dark block, dark words on a light one. */
export function isDark(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 < 125;
}

/** Outfits that exist as pictures with and without a scarf and a tie. Names are parts of the pictures in /images/outfits. */
export interface StandardOutfit { title: string; picture: string; pieces: [string, string] }
export const OUTFITS: StandardOutfit[] = [
  { title: "White and ink", picture: "l0", pieces: ["line-shirt-white", "straight-trouser-ink"] },
  { title: "Cream and stone", picture: "l1", pieces: ["wrap-blouse-cream", "wide-leg-trouser-stone"] },
  { title: "Stripe and grey", picture: "l2", pieces: ["line-shirt-pale-stripe", "straight-trouser-grey"] },
  { title: "Brown on brown", picture: "l3", pieces: ["oversized-shirt-brown", "wide-leg-trouser-chocolate"] },
  { title: "Sky and navy", picture: "l4", pieces: ["draped-top-sky", "pinstripe-skirt-navy"] },
  { title: "White and stone", picture: "l5", pieces: ["line-shirt-white", "wide-leg-trouser-stone"] },
];
export const outfitPicture = (picture: string, scarf = false, tie = false) => `/images/outfits/${picture}${scarf ? "s" : ""}${tie ? "t" : ""}.webp`;

/** An order only keeps the names of its pieces. "The Line Shirt" belongs to "line-shirt". */
export function slugOfName(name: string): string | null {
  const slug = name.toLowerCase().replace(/^the /, "").replace(/[^a-z0-9]+/g, "-");
  return pieceOf(slug) ? slug : null;
}
