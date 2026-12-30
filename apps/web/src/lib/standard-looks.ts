import type { CardItem } from "./section-config";

type Card = Partial<CardItem> & { title: string };
const rail = (name: string) => `/images/rail/${name}.webp`;

/*
 * Drawings that stand in until there are photographs of the clothes, and until the colours are final.
 * Cards saved in the admin panel under Homepage replace them.
 */
export const STANDARD_TOPS: Card[] = [
  { title: "White", image: rail("shirt-white"), products: "line-shirt" },
  { title: "Pale stripe", image: rail("shirt-stripe"), products: "line-shirt" },
  { title: "Sand", image: rail("shirt-sand"), products: "line-shirt" },
  { title: "Oxblood", image: rail("shirt-oxblood"), products: "line-shirt" },
  { title: "Ink", image: rail("shirt-ink"), products: "line-shirt" },
];
export const STANDARD_BOTTOMS: Card[] = [
  { title: "Ink", image: rail("trouser-straight-ink"), products: "straight-trouser" },
  { title: "Sand", image: rail("trouser-wide-sand"), products: "wide-leg-trouser" },
  { title: "Grey", image: rail("trouser-straight-grey"), products: "straight-trouser" },
  { title: "Ink", image: rail("trouser-wide-ink"), products: "wide-leg-trouser" },
  { title: "Oxblood", image: rail("trouser-wide-oxblood"), products: "wide-leg-trouser" },
];
export const STANDARD_LOOKS: Card[] = [
  { title: "White shirt with ink trousers", image: "/images/looks/white-and-ink.webp", products: "line-shirt, straight-trouser" },
  { title: "Ink shirt with sand trousers", image: "/images/looks/ink-and-sand.webp", products: "line-shirt, wide-leg-trouser" },
];
/** The text of a card is the colour of its button. Two colours make stripes. */
export const STANDARD_SHADES: Card[] = [
  { title: "White", text: "#FFFFFF", image: rail("shirt-white") },
  { title: "Pale stripe", text: "#A3B9CD #FFFFFF", image: rail("shirt-stripe") },
  { title: "Sand", text: "#E6DAC5", image: rail("shirt-sand") },
  { title: "Oxblood", text: "#671A20", image: rail("shirt-oxblood") },
  { title: "Ink", text: "#33373D", image: rail("shirt-ink") },
];

export function swatch(text: string): string {
  const [first, second] = text.match(/#[0-9a-f]{6}\b/gi) ?? [];
  if (!first) return "#C9CCCB";
  return second ? `repeating-linear-gradient(90deg, ${first} 0 3px, ${second} 3px 9px)` : first;
}
