import { ChevronDown, Search, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ReactNode } from "react";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { allProducts, categoryTree, getCategories, getCollections, shownCollections } from "@/lib/catalog";
import { formatPrice, imageUrl } from "@/lib/format";
import { bySize, isSoldOut } from "@/lib/product";
import { Fact, list, productInfo } from "@/lib/product-info";
import { searchProducts } from "@/lib/search";
import type { ProductSummary } from "@/lib/types";
import { SortSelect } from "./sort-select";

const KEYS = ["category", "collection", "search", "sale", "tryon", "featured", "stock", "size", "color", "fit", "sleeve", "fabric", "min", "max", "sort"] as const;
type Key = (typeof KEYS)[number];
type Filters = Partial<Record<Key, string>>;
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const PER_PAGE = 12;
const SORTS = [
  { value: "recommended", label: "Recommended", api: "trending" },
  { value: "newest", label: "Newest", api: "newest" },
  { value: "price_asc", label: "Price: low to high", api: "price_asc" },
  { value: "price_desc", label: "Price: high to low", api: "price_desc" },
  { value: "popular", label: "Best selling", api: "popular" },
];

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const has = (values: string[], wanted: string | undefined) => !wanted || list(wanted).some((w) => values.some((v) => same(v, w)));
const fact = (p: ProductSummary, name: Fact) => list(productInfo(p.description).facts[name]).map((v) => v.replace(/^\d+\s*%\s*/, "")).filter(Boolean).map((v) => v[0].toUpperCase() + v.slice(1));

/** Several of these can be chosen at the same time. A size or colour only counts while it is in stock. */
const FACETS: { key: Key; label: string; read: (p: ProductSummary) => string[] }[] = [
  { key: "size", label: "Size", read: (p) => (p.variants ?? []).filter((v) => v.stock !== 0).flatMap((v) => v.size ?? []) },
  { key: "color", label: "Colour", read: (p) => (p.variants ?? []).filter((v) => v.stock !== 0).flatMap((v) => v.color ?? []) },
  { key: "fit", label: "Fit", read: (p) => fact(p, "Fit") },
  { key: "sleeve", label: "Sleeve", read: (p) => fact(p, "Sleeve") },
  { key: "fabric", label: "Fabric", read: (p) => fact(p, "Fabric") },
];

function url(filters: Filters, page = 1) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]);
  if (page > 1) query.set("page", String(page));
  return `/products${query.size ? `?${query}` : ""}`;
}

async function load(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  const filters: Filters = {};
  for (const key of KEYS) {
    const value = params[key];
    if (typeof value === "string" && value.trim()) filters[key] = value.trim().slice(0, 200);
  }
  const [categories, collections] = await Promise.all([getCategories(), getCollections()]);
  const chosen = list(filters.category).flatMap((slug) => categories.find((c) => c.slug === slug) ?? []);
  const collection = collections.find((c) => c.slug === filters.collection);
  const title = chosen.length ? chosen.map((c) => c.name).join(" & ") : collection?.name || (filters.sale ? "On sale" : filters.tryon ? "Preview on me" : filters.featured ? "Featured" : filters.sort === "newest" ? "New in" : "Shop all");
  return { filters, categories, collections, chosen, collection, title, page: Math.max(1, Math.trunc(Number(params.page)) || 1) };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { filters, title, chosen } = await load(searchParams);
  const narrowed = KEYS.some((k) => filters[k] && !["category", "sort"].includes(k));
  return {
    title: chosen.length ? `${title} for women` : title === "Shop all" ? "Shop all women's clothing" : title,
    description: chosen[0]?.description || `${title}: contemporary women's fashion designed by Varkaya, with delivery across Pakistan.`,
    alternates: { canonical: url(chosen.length ? { category: filters.category } : {}) },
    // Filtered lists are endless, so search engines should not list them.
    robots: narrowed ? { index: false } : undefined,
  };
}

function Group({ label, open, children }: { label: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group/f border-b border-varkaya-dark/10">
      <summary className="flex items-center justify-between py-3.5 text-sm font-medium text-varkaya-dark cursor-pointer list-none">{label}<ChevronDown size={15} strokeWidth={1.5} className="transition-transform group-open/f:rotate-180" /></summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

export default async function ProductListingPage({ searchParams }: Props) {
  const { filters, categories, collections, chosen, collection, title, page } = await load(searchParams);
  const sort = SORTS.find((s) => s.value === filters.sort) ?? SORTS[0];
  const everything = await allProducts({ sort: sort.api, ...(filters.collection && { collection: filters.collection }), ...(filters.sale && { onSale: "true" }) });
  const products = filters.search ? searchProducts(filters.search, everything, categories).products : everything;

  const slugs = new Set(chosen.flatMap((c) => [c.slug, ...categories.filter((s) => s.parentId === c.id).map((s) => s.slug)]));
  const scope = products.filter((p) => (!filters.category || slugs.has(p.category?.slug ?? "")) && (!filters.tryon || p.aiTryOnEnabled) && (!filters.featured || p.featured));
  const [min, max] = [Number(filters.min) || 0, Number(filters.max) || Infinity];
  const matches = scope.filter((p) =>
    (!filters.stock || !isSoldOut(p)) && Number(p.price) >= min && Number(p.price) <= max && FACETS.every((f) => has(f.read(p), filters[f.key]))
    // The chosen size has to be there in the chosen colour.
    && (!(filters.size && filters.color) || (p.variants ?? []).some((v) => v.stock !== 0 && has([v.size ?? ""], filters.size) && has([v.color ?? ""], filters.color)))
  );
  const pages = Math.ceil(matches.length / PER_PAGE);
  const shown = matches.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const toggled = (key: Key, value: string) => {
    const current = list(filters[key]);
    const next = current.some((v) => same(v, value)) ? current.filter((v) => !same(v, value)) : [...current, value];
    return url({ ...filters, [key]: next.join(",") || undefined });
  };
  const tree = categoryTree(categories);
  const active = [
    ...chosen.map((c) => ({ label: c.name, href: toggled("category", c.slug) })),
    ...(collection ? [{ label: collection.name, href: url({ ...filters, collection: undefined }) }] : []),
    ...(filters.search ? [{ label: `“${filters.search}”`, href: url({ ...filters, search: undefined }) }] : []),
    ...(["sale", "tryon", "featured", "stock"] as const).filter((k) => filters[k]).map((k) => ({ label: { sale: "On sale", tryon: "Preview on me", featured: "Featured", stock: "In stock" }[k], href: url({ ...filters, [k]: undefined }) })),
    ...FACETS.flatMap((f) => list(filters[f.key]).map((v) => ({ label: `${f.label}: ${v}`, href: toggled(f.key, v) }))),
    ...(filters.min || filters.max ? [{ label: `${filters.min ? formatPrice(min) : "Up"} to ${filters.max ? formatPrice(max) : "any price"}`, href: url({ ...filters, min: undefined, max: undefined }) }] : []),
  ];

  const option = (selected: boolean) => `block py-1.5 text-sm ${selected ? "text-varkaya-dark font-medium underline underline-offset-4" : "text-varkaya-text hover:underline underline-offset-4"}`;
  const hidden = (without: Key[]) => Object.entries(filters).filter(([k]) => !without.includes(k as Key)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
  const filterLinks = (
    <>
      <form action="/products" className="relative mb-3" role="search">
        <Search size={15} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-varkaya-text-light" />
        {hidden(["search"])}
        <input type="search" name="search" key={filters.search} defaultValue={filters.search} maxLength={100} aria-label="Search in products" placeholder="Search in products" className="field pl-9 py-2.5" />
      </form>
      <Group label="Category" open>
        <Link href={url({ ...filters, category: undefined })} className={option(!filters.category)}>All</Link>
        {tree.map((c) => (
          <div key={c.id}>
            <Link href={url({ ...filters, category: c.slug })} className={option(filters.category === c.slug)}>{c.name}</Link>
            {(slugs.has(c.slug) || c.subs.some((s) => slugs.has(s.slug))) && c.subs.map((s) => <Link key={s.id} href={url({ ...filters, category: s.slug })} className={`${option(filters.category === s.slug)} pl-4`}>{s.name}</Link>)}
          </div>
        ))}
      </Group>
      {FACETS.map((f) => {
        const selected = list(filters[f.key]);
        const values = [...new Map([...scope.flatMap(f.read), ...selected].map((v) => [v.toLowerCase(), v])).values()].sort(f.key === "size" ? bySize : undefined);
        if (values.length < 2 && !selected.length) return null;
        return (
          <Group key={f.key} label={f.label} open={selected.length > 0 || f.key === "size"}>
            <div className="flex flex-wrap gap-2">
              {values.map((v) => {
                const on = selected.some((s) => same(s, v));
                return <Link key={v} href={toggled(f.key, v)} aria-current={on ? "true" : undefined} className={`px-3 py-1.5 text-xs border ${on ? "bg-varkaya-dark border-varkaya-dark text-white" : "border-varkaya-dark/20 hover:border-varkaya-dark"}`}>{v}</Link>;
              })}
            </div>
          </Group>
        );
      })}
      <Group label="Price" open={!!(filters.min || filters.max)}>
        <form action="/products" className="flex items-center gap-2">
          {hidden(["min", "max"])}
          <input type="number" name="min" min={0} defaultValue={filters.min} aria-label="Lowest price in rupees" placeholder="From" className="field px-2.5 py-2 min-w-0" />
          <input type="number" name="max" min={0} defaultValue={filters.max} aria-label="Highest price in rupees" placeholder="To" className="field px-2.5 py-2 min-w-0" />
          <button className="text-sm underline underline-offset-4 py-2">Apply</button>
        </form>
      </Group>
      {collections.some((c) => c._count.products > 0) && (
        <Group label="Collection" open={!!collection}>
          {shownCollections(collections).map((c) => <Link key={c.id} href={url({ ...filters, collection: filters.collection === c.slug ? undefined : c.slug })} className={option(filters.collection === c.slug)}>{c.name}</Link>)}
        </Group>
      )}
      <Group label="Availability" open>
        <Link href={url({ ...filters, stock: filters.stock ? undefined : "true" })} className={option(!!filters.stock)}>In stock</Link>
        <Link href={url({ ...filters, sale: filters.sale ? undefined : "true" })} className={option(!!filters.sale)}>On sale</Link>
      </Group>
    </>
  );

  const parent = chosen.length === 1 ? tree.find((c) => c.id === chosen[0].id || c.subs.some((s) => s.id === chosen[0].id)) : undefined;
  const others = tree.filter((c) => c !== parent);
  const banner = chosen.length === 1 ? chosen[0].imageUrl : null;
  const intro = chosen.length === 1 ? chosen[0].description : chosen.length || filters.search ? null : "Explore the Varkaya wardrobe";

  return (
    <>
      <div className={`relative overflow-hidden text-center px-4 ${banner ? "min-h-72 sm:min-h-80 flex items-center justify-center bg-varkaya-dark text-white" : "pt-10 sm:pt-16"}`}>
        {banner && <><img src={imageUrl(banner, 2000)} alt="" className="absolute inset-0 w-full h-full object-cover" /><div className="absolute inset-0 bg-black/40" /></>}
        <div className="relative">
          <h1 className="font-heading text-4xl sm:text-6xl font-light text-balance">{title}</h1>
          {intro && <p className={`text-sm sm:text-base mt-3 max-w-xl mx-auto ${banner ? "text-white/90" : "text-varkaya-text-light"}`}>{intro}</p>}
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24">
        {parent && parent.subs.length > 0 && (
          <nav aria-label={`Kinds of ${parent.name.toLowerCase()}`} className="flex sm:justify-center gap-6 overflow-x-auto mt-8 text-sm whitespace-nowrap">
            {[{ ...parent, name: `All ${parent.name.toLowerCase()}` }, ...parent.subs].map((c) => <Link key={c.id} href={url({ category: c.slug })} aria-current={chosen[0].id === c.id ? "page" : undefined} className={`pb-1.5 border-b ${chosen[0].id === c.id ? "border-varkaya-dark text-varkaya-dark" : "border-transparent text-varkaya-text-light hover:text-varkaya-dark"}`}>{c.name}</Link>)}
          </nav>
        )}
        <div className="flex items-center justify-between gap-4 my-8 pb-4 border-b border-varkaya-dark/10">
          <p className="text-sm text-varkaya-text-light">{matches.length} {matches.length === 1 ? "product" : "products"}</p>
          <SortSelect value={sort.value} options={SORTS.map((s) => ({ value: s.value, label: s.label, href: url({ ...filters, sort: s.value }) }))} />
        </div>
        <details className="lg:hidden border border-varkaya-dark/20 bg-white mb-8">
          <summary className="px-4 py-3.5 text-sm font-medium cursor-pointer">Filter{active.length > 0 && ` (${active.length})`}</summary>
          <div className="px-4 pb-4 pt-2">{filterLinks}</div>
        </details>

        <div className="flex gap-12">
          <aside className="w-56 flex-shrink-0 hidden lg:block">{filterLinks}</aside>
          <div className="flex-1 min-w-0">
            {active.length > 0 && (
              <div className="flex items-center gap-2 mb-8 flex-wrap">
                {active.map((f) => <Link key={f.label} href={f.href} aria-label={`Remove filter ${f.label}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-varkaya-dark/5 text-xs text-varkaya-dark hover:bg-varkaya-dark/10">{f.label}<X size={12} /></Link>)}
                <Link href="/products" className="text-xs text-varkaya-text-light underline underline-offset-4 ml-1">Clear all</Link>
              </div>
            )}
            {shown.length > 0 ? <ProductGrid products={shown} columns={3} /> : (
              <div className="text-center py-20 max-w-sm mx-auto">
                <h2 className="font-heading text-3xl font-light mb-3">{scope.length > 0 ? "Nothing matches these filters" : products.length > 0 || filters.search ? "Nothing here right now" : "New pieces are on their way"}</h2>
                <p className="text-sm text-varkaya-text-light mb-7">{scope.length > 0 ? "Try removing one of them." : "Leave your email and we will tell you when they arrive."}</p>
                {scope.length > 0 ? <Link href={url({ category: filters.category })} className="btn-outline">Clear filters</Link> : <Link href="/#newsletter" className="btn-outline">Tell me first</Link>}
              </div>
            )}
            <Pagination page={page} pages={pages} href={(p) => url(filters, p)} />
          </div>
        </div>

        {parent && others.length > 0 && (
          <section className="mt-20 pt-12 border-t border-varkaya-dark/10 text-center">
            <h2 className="font-heading text-3xl font-light mb-6">Wear it with</h2>
            <div className="flex justify-center flex-wrap gap-x-10 gap-y-4">{others.map((c) => <Link key={c.id} href={url({ category: c.slug })} className="text-link">{c.name}</Link>)}</div>
          </section>
        )}
      </div>
    </>
  );
}
