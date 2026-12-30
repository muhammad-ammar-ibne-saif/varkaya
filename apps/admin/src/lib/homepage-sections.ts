import type { FieldDef } from "@/components/form-fields";

const button: FieldDef[] = [{ key: "ctaText", label: "Button text", max: 40 }, { key: "ctaLink", label: "Button link", type: "link" }];
const title: FieldDef = { key: "title", label: "Title", max: 120 };
const subtitle: FieldDef = { key: "subtitle", label: "Text below the title", max: 300 };
const heading: FieldDef = { key: "heading", label: "Title", max: 120 };
const description: FieldDef = { key: "description", label: "Text", type: "textarea", max: 500 };
const items = (hint?: string): FieldDef => ({ key: "items", label: "Items", type: "items", hint: hint ?? "Without items the shop shows its standard ones." });
const cards = (parts: FieldDef["parts"], hint = "Without cards the shop shows its standard ones."): FieldDef => ({ key: "cards", label: "Cards", type: "cards", parts, hint });
const count: FieldDef = { key: "count", label: "Number of products", type: "number", min: 1, max: 24, placeholder: "4" };

const RAIL = "Each card is one hanger, six at most: the title is the colour, the picture a cut-out with a transparent background, and the product its web address.";

/** The settings of every homepage section. The names must match what the shop reads in its homepage. */
export const HOMEPAGE_SECTIONS: Record<string, { label: string; about: string; fields: FieldDef[] }> = {
  outfit_rail: { label: "Outfit rail", about: "Shirts and trousers on a clothing rail. Visitors put an outfit together.", fields: [
    title, subtitle,
    { ...cards(["image", "products"], `${RAIL} Without cards the shop shows its drawings.`), key: "tops", label: "Shirts, on the left" },
    { ...cards(["image", "products"], RAIL), key: "bottoms", label: "Trousers, on the right" },
    { key: "imageUrl", label: "Wall behind the clothes", type: "image", folder: "content" },
  ] },
  colour_studio: { label: "One piece in its colours", about: "A large picture that changes when a colour is chosen.", fields: [
    title, { key: "product", label: "Product", max: 100, placeholder: "line-shirt", hint: "The last part of the product's web address." },
    cards(["image"], "The title is the name of the colour and the text its code, such as #671A20. Two codes make stripes. Use cut-out pictures of the same size."),
    { key: "ctaText", label: "Button text", max: 40 }, { key: "imageUrl", label: "Wall behind the piece", type: "image", folder: "content" },
  ] },
  made_to_order: { label: "How a piece is made", about: "The steps of an order, under a moving tape measure.", fields: [title, items()] },
  hero_carousel: { label: "Hero slides", about: "The pictures are managed under Hero slides.", fields: [
    { key: "autoplay", label: "Change slides automatically", type: "toggle", fallback: true },
    { key: "interval", label: "Seconds per slide", type: "number", min: 2, max: 60, placeholder: "5" },
    { key: "showDots", label: "Show dots", type: "toggle", fallback: true },
    { key: "secondText", label: "Second link", max: 40, placeholder: "Explore Varkaya" },
    { key: "secondLink", label: "Where the second link goes", type: "link", placeholder: "/about" },
  ] },
  category_tiles: { label: "Shop by category", about: "Large tiles that open a category.", fields: [title, subtitle, cards(["image", "link"])] },
  new_collection: { label: "New collection", about: "Products of one collection. Until it has products, the newest ones are shown.", fields: [{ key: "eyebrow", label: "Small line above the title", max: 60, placeholder: "Chapter 01" }, title, subtitle, { key: "collection", label: "Web address of the collection", max: 100, placeholder: "chapter-01" }, count] },
  wardrobe_edits: { label: "The Varkaya wardrobe", about: "Three pictures that open an edit.", fields: [title, subtitle, cards(["image", "link"])] },
  shop_the_look: { label: "Complete the look", about: "Large pictures of whole outfits, each with its pieces and prices.", fields: [title, subtitle, cards(["image", "products"])] },
  brand_story: { label: "Designed with intention", about: "Your design philosophy, with a list of details.", fields: [heading, description, { key: "imageUrl", label: "Picture", type: "image", folder: "content" }, items(), ...button] },
  gallery: { label: "Instagram and customers", about: "Real pictures only, with permission. Hidden until there is one.", fields: [title, subtitle, cards(["image", "link"], "The title describes the picture for people who cannot see it.")] },
  brand_features: { label: "Benefits row", about: "Short benefits, such as free delivery.", fields: [title, subtitle, items()] },
  ai_tryon_banner: { label: "Virtual try-on banner", about: "Hidden while virtual try-on is switched off.", fields: [heading, description, ...button] },
  trending_products: { label: "Trending products", about: "Products marked as Trending.", fields: [title, subtitle, count] },
  featured_products: { label: "Featured products", about: "Products marked as Featured.", fields: [title, subtitle, count] },
  collections_grid: { label: "Collections", about: "Pictures that link to your collections.", fields: [title, subtitle, { key: "maxDisplay", label: "Number of collections", type: "number", min: 1, max: 24, placeholder: "6" }, { key: "showFeaturedOnly", label: "Only featured collections", type: "toggle", fallback: true }] },
  ai_features: { label: "Smart features", about: "Explains try-on, search and style match.", fields: [heading, description, items()] },
  promo_banner: { label: "Offer banner", about: "Needs a title. Hidden when its discount code has ended.", fields: [heading, description, { key: "code", label: "Discount code", max: 50, hint: "Create the code under Promotions first." }, ...button] },
  why_us: { label: "Why choose us", about: "Reasons to buy from you.", fields: [title, subtitle, items()] },
  text_block: { label: "Text and picture", about: "Free text with an optional picture and button.", fields: [heading, { key: "content", label: "Text", type: "textarea", max: 5000, hint: "Start a line with - for a list. Use **bold** and [text](/link)." }, { key: "imageUrl", label: "Picture", type: "image", folder: "content" }, ...button] },
  newsletter: { label: "Newsletter sign-up", about: "Addresses appear under Newsletter.", fields: [heading, description, { key: "imageUrl", label: "Picture behind it", type: "image", folder: "content" }, { key: "buttonText", label: "Button text", max: 40 }, { key: "placeholder", label: "Text inside the empty field", max: 60 }] },
};

export interface HomepageSection { id: string; type: string; order: number; visible: boolean; config: string }

/** Reads saved settings, including the older names that some fields used to have. */
export function readConfig(section: HomepageSection): Record<string, unknown> {
  let config: Record<string, unknown> = {};
  try {
    config = JSON.parse(section.config || "{}") ?? {};
  } catch {}
  if (section.type === "ai_tryon_banner") config.ctaText ??= config.cta;
  if (section.type === "newsletter") config.description ??= config.subtitle;
  if (typeof config.interval === "number" && config.interval >= 100) config.interval = config.interval / 1000;
  if (Array.isArray(config.items)) config.items = config.items.map((i) => (typeof i === "string" ? { title: i, text: "" } : { title: String(i?.title ?? ""), text: String(i?.text ?? "") }));
  return config;
}
