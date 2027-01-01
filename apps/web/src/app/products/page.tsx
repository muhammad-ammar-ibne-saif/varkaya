import { ChevronDown, Search, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ReactNode } from "react";
import { NewsletterForm } from "@/components/newsletter-form";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { Band } from "@/components/stage";
import { allProducts, categoryTree, getCategories, getCollections, shownCollections } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { bySize, isSoldOut } from "@/lib/product";
import { type Fact, fact, list } from "@/lib/product-info";
import { searchProducts } from "@/lib/search";
import { BLOCKS, isCutout, picturesOf } from "@/lib/standard-clothes";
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
const values = (p: ProductSummary, name: Fact) => list(fact(p, name)).map((v) => v.replace(/^\d+\s*%\s*/, "")).filter(Boolean).map((v) => v[0].toUpperCase() + v.slice(1));

/** Several of these can be chosen at the same time. A size or colour only counts while it is in stock. */
const FACETS: { key: Key; label: string; read: (p: ProductSummary) => string[] }[] = [
  { key: "size", label: "Size", read: (p) => (p.variants ?? []).filter((v) => v.stock !== 0).flatMap((v) => v.size ?? []) },
  { key: "color", label: "Colour", read: (p) => (p.variants ?? []).filter((v) => v.stock !== 0).flatMap((v) => v.color ?? []) },
  { key: "fit", label: "Fit", read: (p) => values(p, "Fit") },
  { key: "sleeve", label: "Sleeve", read: (p) => values(p, "Sleeve") },
  { key: "fabric", label: "Fabric", read: (p) => values(p, "Fabric") },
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
  const title = chosen.length ? chosen.map((c) => c.name).join(" & ") : collection?.name || (filters.sale ? "On sale" : filters.tryon ? "See it on me" : filters.featured ? "Featured" : filters.sort === "newest" ? "New in" : "Shop all");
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
      <summary className="flex items-center justify-between py-3.5 font-medium text-varkaya-dark cursor-pointer list-none">{label}<ChevronDown size={15} strokeWidth={1.5} className="transition-transform group-open/f:rotate-180" /></summary>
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
    ...(["sale", "tryon", "featured", "stock"] as const).filter((k) => filters[k]).map((k) => ({ label: { sale: "On sale", tryon: "See it on me", featured: "Featured", stock: "In stock" }[k], href: url({ ...filters, [k]: undefined }) })),
    ...FACETS.flatMap((f) => list(filters[f.key]).map((v) => ({ label: `${f.label}: ${v}`, href: toggled(f.key, v) }))),
    ...(filters.min || filters.max ? [{ label: `${filters.min ? formatPrice(min) : "Up"} to ${filters.max ? formatPrice(max) : "any price"}`, href: url({ ...filters, min: undefined, max: undefined }) }] : []),
  ];

  const option = (selected: boolean) => `block py-2 ${selected ? "text-varkaya-dark font-medium underline underline-offset-4" : "text-varkaya-text hover:underline underline-offset-4"}`;
  const hidden = (without: Key[]) => Object.entries(filters).filter(([k]) => !without.includes(k as Key)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
  const filterLinks = (
    <>
      <form action="/products" className="relative mb-3" role="search">
        <Search size={15} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2" />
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
                return <Link key={v} href={toggled(f.key, v)} aria-current={on ? "true" : undefined} className={`px-3.5 py-2.5 border ${on ? "bg-varkaya-dark border-varkaya-dark text-white" : "border-varkaya-dark/20 hover:border-varkaya-dark"}`}>{v}</Link>;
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
  const everywhere = !chosen.length && !collection && title === "Shop all";
  const intro = (chosen.length === 1 && chosen[0].description) || (everywhere ? "Every piece goes with the next one." : "");
  // Three pieces of this list hang in front of the title.
  const hanging = (matches.length ? matches : scope).flatMap((p) => picturesOf(p).slice(0, 1)).filter(isCutout).slice(0, 3);
  const colours = [...new Map(scope.flatMap((p) => (p.variants ?? []).filter((v) => v.stock !== 0 && v.color && v.colorHex).map((v) => [v.color!.toLowerCase(), { name: v.color!, hex: v.colorHex! }] as const))).values()];
  const kinds = parent ? [{ ...parent, name: `All ${parent.name.toLowerCase()}` }, ...parent.subs] : tree;
  const tab = (selected: boolean) => `flex-none inline-flex items-center min-h-12 border-b-[3px] text-[19px] lg:text-[21px] font-medium tracking-[-0.02em] ${selected ? "border-varkaya-dark" : "border-transparent hover:border-varkaya-dark/30"}`;

  return (
    <>
      <Band
        title={everywhere ? "Everything" : title} dark={everywhere} from={everywhere ? "rgb(var(--vk-primary))" : BLOCKS.sky} to={everywhere ? BLOCKS.steel : BLOCKS.clay} max={everywhere ? 262 : 372} room={title.length < 8 ? 0.62 : 0.9}
        figure={hanging.length > 0 && (
          <div aria-hidden="true" className="absolute z-[2] right-0 lg:right-[3%] bottom-[-14%] lg:bottom-[-6%] w-[76vw] lg:w-[50vw] max-w-[820px] flex">
            {hanging.map((src, i) => <img key={src} src={src} alt="" className="w-[46%] h-auto -mr-[19%] drop-shadow-[18px_18px_18px_rgba(20,10,8,.4)]" style={{ marginTop: `${i * 4}%` }} />)}
          </div>
        )}
      >
        {intro && <p className="absolute left-5 sm:left-8 lg:left-12 bottom-6 lg:bottom-10 max-w-[210px] lg:max-w-[430px] text-[17px] lg:text-[21px] leading-[1.4]">{intro}</p>}
      </Band>

      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-5 lg:pt-8 pb-16 lg:pb-24">
        <nav aria-label="Kinds" className="flex gap-5 lg:gap-7 overflow-x-auto [scrollbar-width:none] -mx-5 px-5 sm:mx-0 sm:px-0">
          {!parent && <Link href={url({ ...filters, category: undefined })} aria-current={!filters.category ? "page" : undefined} className={tab(!filters.category)}>All</Link>}
          {kinds.map((c) => <Link key={c.id} href={url({ ...filters, category: c.slug })} aria-current={chosen[0]?.id === c.id ? "page" : undefined} className={tab(chosen[0]?.id === c.id)}>{c.name}</Link>)}
          {parent && <Link href="/products" className={tab(false)}>Shop all</Link>}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4 mt-4 lg:mt-5">
          <div className="flex flex-wrap gap-1 -ml-1.5" role="group" aria-label="Colour">
            {colours.map(({ name, hex }) => {
              const on = list(filters.color).some((c) => same(c, name));
              return <Link key={name} href={toggled("color", name)} title={name} aria-label={on ? `${name}, chosen` : name} className="w-11 h-11 flex items-center justify-center"><span className={`w-[30px] h-[30px] rounded-full ${on ? "ring-2 ring-varkaya-dark ring-offset-[3px] ring-offset-varkaya-cream" : "ring-1 ring-varkaya-dark/40"}`} style={{ background: hex }} /></Link>;
            })}
          </div>
          <SortSelect value={sort.value} options={SORTS.map((s) => ({ value: s.value, label: s.label, href: url({ ...filters, sort: s.value }) }))} />
        </div>

        <details className="group/all mt-3 border-y border-varkaya-dark/20">
          <summary className="flex items-center justify-between min-h-14 font-medium cursor-pointer list-none">All filters{active.length > 0 && ` (${active.length})`}<ChevronDown size={19} strokeWidth={1.5} className="transition-transform group-open/all:rotate-180" /></summary>
          <div className="pb-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-10">{filterLinks}</div>
        </details>

        {active.length > 0 && (
          <div className="flex items-center gap-2 mt-5 flex-wrap">
            {active.map((f) => <Link key={f.label} href={f.href} aria-label={`Remove the filter ${f.label}`} className="inline-flex items-center gap-2 min-h-10 px-3.5 bg-varkaya-dark text-white hover:opacity-85">{f.label}<X size={16} /></Link>)}
            <Link href="/products" className="underline underline-offset-4 ml-2 py-2">Clear all</Link>
          </div>
        )}
        <p className="my-5 text-varkaya-text-light">{matches.length} {matches.length === 1 ? "piece" : "pieces"}</p>

        {shown.length > 0 ? <ProductGrid products={shown} /> : (
          <div className="py-10 lg:py-16 max-w-xl">
            <h2 className="display">{scope.length > 0 ? "Nothing matches these filters" : products.length > 0 || filters.search ? "Nothing here right now" : "New pieces are on their way"}</h2>
            <p className="mt-4 mb-7 text-lg">{scope.length > 0 ? "Try without one of them." : "Leave your email and we will tell you when they arrive."}</p>
            {scope.length > 0 ? <Link href={url({ category: filters.category })} className="btn-outline">Clear the filters</Link> : <NewsletterForm placeholder="Your email address" buttonText="Tell me" />}
          </div>
        )}
        <Pagination page={page} pages={pages} href={(p) => url(filters, p)} />
      </div>

      {parent && others.length > 0 && (
        <section aria-label="Wear it with" className="grid sm:grid-cols-2">
          {others.slice(0, 2).map((c, i) => (
            <Link key={c.id} href={url({ category: c.slug })} className={`group relative flex h-[210px] lg:h-[300px] p-5 lg:p-10 overflow-hidden ${i ? "bg-block-clay" : "bg-block-bark text-white"}`}>
              <span className="giant text-[min(15vw,112px)] sm:text-[min(7.5vw,112px)] group-hover:underline decoration-[3px] underline-offset-[12px]">{c.name}</span>
            </Link>
          ))}
        </section>
      )}
    </>
  );
}
