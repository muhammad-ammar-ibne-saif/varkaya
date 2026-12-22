"use client";

import { Edit, ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAction, useToast } from "@/components/toast";
import { Badge, buttonClass, IconButton, Input, Load, Page, Pager, Table, Tabs, Thumb } from "@/components/ui";
import { api } from "@/lib/api";
import { money, plural, storeUrl } from "@/lib/format";
import { useDebounced, useLoad } from "@/lib/use-load";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: string;
  compareAtPrice: string | null;
  status: string;
  aiTryOnEnabled: boolean;
  trending: boolean;
  featured: boolean;
  images: { url: string }[];
  category: { name: string } | null;
  variants: { stock: number }[];
}

const STATUS = { published: { label: "Published", color: "green" }, draft: { label: "Draft", color: "yellow" }, archived: { label: "Archived", color: "gray" } } as const;

export default function ProductsPage() {
  const toast = useToast();
  const { busy, run } = useAction();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ status, search: useDebounced(search.trim()), page: String(page), limit: "20" });
  const state = useLoad<{ products: Product[]; total: number; pages: number }>(`/api/admin/products?${query}`);

  async function remove(p: Product) {
    if (!confirm(`Delete “${p.name}”? This cannot be undone. A product that was already ordered is archived instead.`)) return;
    await run(async () => {
      const result = await api<{ archived?: boolean }>(`/api/admin/products/${p.id}`, { method: "DELETE" });
      toast(result.archived ? "The product has orders, so it was archived" : "Product deleted");
    });
    await state.reload();
  }

  return (
    <Page wide title="Products" subtitle={state.data && plural(state.data.total, "product")} actions={<Link href="/products/new" className={buttonClass()}><Plus size={16} />Add product</Link>}>
      <Input label="Find a product" type="search" placeholder="Name, category or designer" wrapperClass="max-w-md mb-4" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      <Tabs value={status} onChange={(s) => { setStatus(s); setPage(1); }} options={[{ value: "all", label: "All" }, ...Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))]} />
      <Load state={state}>
        {({ products, pages }) => (
          <>
            <Table head={[{ label: "Product" }, { label: "Category" }, { label: "Price", right: true }, { label: "Stock", right: true }, { label: "Status" }, { label: "", right: true }]} empty={products.length === 0 && "No products found."}>
              {products.map((p) => {
                const s = STATUS[p.status as keyof typeof STATUS] ?? { label: p.status, color: "gray" as const };
                const stock = p.variants.reduce((sum, v) => sum + v.stock, 0);
                const tags = [p.featured && "Featured", p.trending && "Trending", p.aiTryOnEnabled && "Try-on"].filter(Boolean).join(", ");
                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-3 min-w-56"><div className="flex items-center gap-3"><Thumb url={p.images[0]?.url} /><div><Link href={`/products/${p.id}`} className="font-medium hover:text-varkaya-primary">{p.name}</Link>{tags && <div className="text-xs text-gray-500">{tags}</div>}</div></div></td>
                    <td className="p-3">{p.category?.name || "None"}</td>
                    <td className="p-3 text-right whitespace-nowrap">{money(p.price)}{p.compareAtPrice && <div className="text-xs text-gray-500 line-through">{money(p.compareAtPrice)}</div>}</td>
                    <td className={`p-3 text-right ${stock === 0 ? "text-red-700 font-medium" : ""}`}>{stock}</td>
                    <td className="p-3"><Badge color={s.color}>{s.label}</Badge></td>
                    <td className="p-3">
                      <div className="flex justify-end">
                        {p.status === "published" && <a href={storeUrl(`/products/${p.slug}`)} target="_blank" rel="noopener noreferrer" aria-label={`See ${p.name} in the shop`} title="See in the shop" className="p-2 rounded text-gray-600 hover:bg-gray-100"><ExternalLink size={16} /></a>}
                        <Link href={`/products/${p.id}`} aria-label={`Edit ${p.name}`} title="Edit" className="p-2 rounded text-gray-600 hover:bg-gray-100"><Edit size={16} /></Link>
                        <IconButton label={`Delete ${p.name}`} disabled={busy} onClick={() => remove(p)} className="!text-red-700"><Trash2 size={16} /></IconButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </Table>
            <Pager page={page} pages={pages} onChange={setPage} />
          </>
        )}
      </Load>
    </Page>
  );
}
