import type { Product } from "./product";

/** Pieces that our model can wear in the fitting room. The number is the place in the pictures of /images/fitting. */
export const MODEL_TOPS: Record<string, number> = { "line-shirt-white": 1, "wrap-blouse-cream": 2, "oversized-shirt-brown": 3, "ruffle-blouse-oxblood": 4, "draped-top-black": 5 };
export const MODEL_BOTTOMS: Record<string, number> = { "straight-trouser-ink": 1, "wide-leg-trouser-stone": 2, "pinstripe-skirt-navy": 3, "wide-leg-trouser-taupe": 4 };
/** A tie needs a collar. */
export const COLLARS = [1, 3];

export type Slot = "top" | "bottom" | "scarf" | "tie";
export interface FittingPiece { key: string; slot: Slot; product: Product; colour: string | null; /** Missing when only a photo can show it. */ model?: number; /** It can be shown on a photo. */ photo: boolean }
export type Picks = Partial<Record<Slot, FittingPiece>>;

/** Every top has a strip of twenty pictures: five bottoms, each plain, with a scarf, with a tie and with both. */
export const frameOf = (p: Picks) => (p.bottom?.model ?? 0) * 4 + (p.scarf ? 1 : 0) + (p.tie ? 2 : 0);
export const stripOf = (p: Picks) => `/images/fitting/top-${p.top?.model ?? 0}.webp`;
export const samePicks = (a: Picks, b: Picks) => (["top", "bottom", "scarf", "tie"] as const).every((s) => a[s]?.key === b[s]?.key);
