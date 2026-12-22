import { API_URL } from "./api";

const TIME_ZONE = "Asia/Karachi";

export const money = (amount: number | string | null | undefined) => `Rs. ${Math.round(Number(amount ?? 0)).toLocaleString("en-US")}`;
export const formatDate = (date: string) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
export const formatDateTime = (date: string) => new Date(date).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
/** Today in Pakistan as YYYY-MM-DD, the form a date input needs. */
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** Address of the shop. The admin panel runs on "admin." in front of the shop's own address. */
export function storeUrl(path = ""): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const { protocol, hostname } = window.location;
  const base = configured || (hostname.startsWith("admin.") ? `${protocol}//${hostname.slice(6)}` : "http://localhost:3000");
  return base.replace(/\/+$/, "") + path;
}

/** Uploads live on the API; other addresses that start with a slash are files of the shop. */
export function imageUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("/uploads/")) return API_URL + url;
  return url.startsWith("/") && typeof window !== "undefined" ? storeUrl(url) : url;
}
