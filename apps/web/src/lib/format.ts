export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

/** Uploads live on the API, everything else that starts with a slash is part of this site. */
export function imageUrl(url: string | null | undefined, width?: number): string | undefined {
  if (!url) return undefined;
  // Cloudinary can send a smaller file in the best format for the browser.
  if (width && /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d/.test(url)) {
    return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  if (width && url.startsWith("https://images.unsplash.com/")) return url.replace(/([?&])w=\d+/, `$1w=${width}`);
  return url.startsWith("/uploads/") ? `${API_URL}${url}` : url;
}

export function absoluteUrl(url: string | undefined): string | undefined {
  return url?.startsWith("/") ? `${SITE_URL}${url}` : url;
}

/** The locale is fixed so the server and the browser always print the same text. */
export function formatPrice(amount: number | string): string {
  return `Rs. ${Math.round(Number(amount)).toLocaleString("en-US")}`;
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });
}

/** Percentage off, or null when the product is not really on sale. */
export function discountPercent(price: number | string, compareAt: number | string | null | undefined): number | null {
  const was = Number(compareAt);
  const percent = was > 0 ? Math.round(((was - Number(price)) / was) * 100) : 0;
  return percent > 0 ? percent : null;
}

/** Admin-entered links are only used when they cannot run a script. */
export function safeHref(href: unknown, fallback = "/"): string {
  return typeof href === "string" && /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(href.trim()) ? href.trim() : fallback;
}

/** JSON for a <script> tag. Escaping "<" stops text such as "</script>" from ending the tag early. */
export function jsonLd(data: unknown): { __html: string } {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export function initials(name: string): string {
  return name.split(/\s+/).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}
