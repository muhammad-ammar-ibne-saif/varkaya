import type { MetadataRoute } from "next";
import { fetchContent, fetchProducts, orElse } from "@/lib/api";
import { SITE_URL } from "@/lib/format";
import type { Category, Collection } from "@/lib/types";

export const revalidate = 3600;

const PAGES = ["", "/products", "/collections", "/fitting-room", "/custom-tailoring", "/about", "/contact", "/faqs", "/size-guide", "/shipping", "/refund", "/custom-order-policy", "/privacy", "/terms"];
const MAX_PRODUCT_PAGES = 100;

type Products = { products: { slug: string; updatedAt: string }[]; pages: number };

async function allProducts() {
  const load = (page: number) => orElse(fetchProducts<Products>(`?limit=100&page=${page}`), { products: [], pages: 0 });
  const first = await load(1);
  const list = [...first.products];
  for (let page = 2; page <= Math.min(first.pages, MAX_PRODUCT_PAGES); page++) list.push(...(await load(page)).products);
  return list;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, collections] = await Promise.all([
    allProducts(),
    orElse(fetchContent<Category[]>("/categories"), []),
    orElse(fetchContent<Collection[]>("/collections"), []),
  ]);
  return [
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path}`, priority: path === "" ? 1 : 0.6 })),
    ...categories.filter((c) => c._count.products > 0).map((c) => ({ url: `${SITE_URL}/products?category=${c.slug}`, priority: 0.8 })),
    ...collections.filter((c) => c._count.products > 0).map((c) => ({ url: `${SITE_URL}/collections/${c.slug}`, priority: 0.7 })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}`, lastModified: new Date(p.updatedAt), priority: 0.8 })),
  ];
}
