import { cache } from "react";
import { fetchContent, orElse } from "./api";
import type { NavItem, ShippingMethod } from "./types";

const DEFAULT_COLORS = {
  primary: "#5A0F14",
  background: "#F1F2F0",
  dark: "#17181A",
  gold: "#7C8284",
  green: "#4F5B52",
  text: "#3A3D40",
  textLight: "#55595C",
};

// Google returns an error for a weight that a font does not have. The admin panel offers these fonts.
const FONT_WEIGHTS: Record<string, string> = {
  "Hanken Grotesk": "300;400;500;600;700",
  "Cormorant Garamond": "300;400;500;600;700",
  "Playfair Display": "400;500;600;700",
  "Libre Baskerville": "400;700",
  "DM Serif Display": "400",
  Marcellus: "400",
  Lora: "400;500;600;700",
  Inter: "300;400;500;600;700",
  Poppins: "300;400;500;600;700",
  Montserrat: "300;400;500;600;700",
  "Work Sans": "300;400;500;600;700",
  "DM Sans": "300;400;500;600;700",
  Lato: "300;400;700",
};

const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const text = (value: unknown, fallback = "") => (typeof value === "string" ? value.trim() : "") || fallback;

function texts<K extends string>(value: unknown, keys: readonly K[]): Record<K, string> {
  const source = record(value);
  return Object.fromEntries(keys.map((k) => [k, text(source[k])])) as Record<K, string>;
}

/** Everything the admin controls under Site Settings, checked before it is used in a page. */
export const getSite = cache(async () => {
  const settings = await orElse(fetchContent<Record<string, unknown>>("/settings"), {});
  const savedColors = record(settings.colors);
  const colors = Object.fromEntries(
    Object.entries(DEFAULT_COLORS).map(([key, fallback]) => {
      const value = savedColors[key];
      return [key, typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback];
    })
  ) as typeof DEFAULT_COLORS;
  const fonts = record(settings.fonts);
  const font = (key: string, fallback: string) => {
    const name = text(fonts[key]);
    return Object.hasOwn(FONT_WEIGHTS, name) ? name : fallback;
  };
  // The first version of the shop saved this placeholder but never showed it.
  const savedLogo = text(settings.logo_url);
  const contact = texts(settings.contact, ["email", "phone", "whatsapp", "hours", "address"] as const);

  return {
    brandName: text(settings.brand_name, "VARKAYA"),
    tagline: text(settings.tagline),
    logoUrl: savedLogo && savedLogo !== "/images/logo.svg" ? savedLogo : "/logo.png",
    // Under Payment methods in the admin panel.
    showCardLogos: settings.show_card_logos !== false,
    colors,
    fonts: { heading: font("heading", "Hanken Grotesk"), body: font("body", "Hanken Grotesk") },
    seo: texts(settings.seo, ["title", "description", "keywords", "ogImage", "googleVerification"] as const),
    contact,
    social: texts(settings.social, ["instagram", "facebook", "tiktok", "youtube"] as const),
    footer: texts(settings.footer, ["about", "note"] as const),
    sizeCharts: Array.isArray(settings.size_charts) ? (settings.size_charts as { name: string; rows: string[][]; tips: string[] }[]) : [],
  };
});

export type Site = Awaited<ReturnType<typeof getSite>>;

/** "#7B2332" to "123 35 50", the form Tailwind needs to apply opacity. */
export function rgb(hex: string): string {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
}

export function fontUrl(name: string): string {
  return `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, "+")}:wght@${FONT_WEIGHTS[name]}&display=swap`;
}

/** Local numbers such as 0300 1234567 need the country code for a WhatsApp link. */
export function whatsappUrl(number: string): string | null {
  const digits = number.replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "92");
  return digits.length >= 10 ? `https://wa.me/${digits}` : null;
}

export const getNavigation = cache(async (location: string) => {
  const items = await orElse(fetchContent<NavItem[]>(`/navigation?location=${location}`), []);
  return items.filter((i) => !i.parentId);
});

export const getAiSettings = cache(async () => {
  const settings = await orElse(fetchContent<Record<string, unknown>>("/ai-settings"), {});
  const tags = settings.search_trending_tags;
  return {
    tryOnEnabled: settings.tryon_enabled !== false,
    styleMatchEnabled: settings.style_match_enabled !== false,
    searchTags: Array.isArray(tags) ? tags.filter((t): t is string => typeof t === "string" && !!t.trim()).slice(0, 12) : [],
  };
});

export const getShipping = cache(async () => {
  const methods = await orElse(fetchContent<ShippingMethod[]>("/shipping-methods"), []);
  const thresholds = methods.filter((m) => m.freeAbove !== null).map((m) => Number(m.freeAbove));
  return {
    freeAbove: thresholds.length ? Math.min(...thresholds) : null,
    estimatedDays: methods[0]?.estimatedDays || null,
    standardPrice: methods[0] ? Number(methods[0].price) : null,
  };
});
