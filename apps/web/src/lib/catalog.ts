import { fetchContent, fetchProducts, orElse } from "./api";
import type { Category, Collection, ProductPage, ProductSummary } from "./types";

const MAX_PAGES = 10;

export interface CategoryNode extends Category {
  /** Products in this category and the ones below it. */
  total: number;
  subs: Category[];
}

export const getCategories = () => orElse(fetchContent<Category[]>("/categories"), []);
export const getCollections = () => orElse(fetchContent<Collection[]>("/collections"), []);

/** Leaves out what is empty, unless everything is, as in a shop that is about to open. */
function filled<T>(items: T[], count: (item: T) => number): T[] {
  const some = items.filter((i) => count(i) > 0);
  return some.length ? some : items;
}

export const shownCollections = (collections: Collection[]) => filled(collections, (c) => c._count.products);

export function categoryTree(categories: Category[]): CategoryNode[] {
  const nodes = categories.filter((c) => !c.parentId).map((c) => {
    const subs = categories.filter((s) => s.parentId === c.id);
    return { ...c, subs, total: [c, ...subs].reduce((sum, s) => sum + s._count.products, 0) };
  });
  const open = nodes.some((n) => n.total > 0);
  return filled(nodes, (n) => n.total).map((n) => (open ? { ...n, subs: n.subs.filter((s) => s._count.products > 0) } : n));
}

/** All published products. The filters of the shop work on this list, because the catalogue of one label is small. */
export async function allProducts(query: Record<string, string> = {}): Promise<ProductSummary[]> {
  const load = (page: number) => fetchProducts<ProductPage>(`?${new URLSearchParams({ ...query, limit: "100", page: String(page) })}`);
  const first = await load(1);
  const rest = await Promise.all(Array.from({ length: Math.min(first.pages, MAX_PAGES) - 1 }, (_, i) => load(i + 2)));
  return [first, ...rest].flatMap((p) => p.products);
}
