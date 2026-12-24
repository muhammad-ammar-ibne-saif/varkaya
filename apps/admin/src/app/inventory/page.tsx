"use client";

import Link from "next/link";
import { useState } from "react";
import { useAction } from "@/components/toast";
import { Badge, Button, Input, inputClass, Load, Page, Pager, Stat, Table, Tabs, Thumb } from "@/components/ui";
import { api } from "@/lib/api";
import { useDebounced, useLoad } from "@/lib/use-load";

interface Summary { totalStock: number; lowStock: number; outOfStock: number; totalProducts: number }
interface InventoryProduct {
  id: string;
  name: string;
  status: string;
  totalStock: number;
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  variants: { id: string; size: string | null; color: string | null; stock: number }[];
  images: { url: string }[];
}

const STOCK = { in_stock: { label: "In stock", color: "green" }, low_stock: { label: "Low", color: "yellow" }, out_of_stock: { label: "Sold out", color: "red" } } as const;
const BATCH = 100;

export default function InventoryPage() {
  const { busy, run } = useAction();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [edits, setEdits] = useState<Record<string, { stock: string; was: number }>>({});
  const query = new URLSearchParams({ status: filter, search: useDebounced(search.trim()), page: String(page) });
  const summary = useLoad<Summary>("/api/admin/inventory/summary");
  const state = useLoad<{ products: InventoryProduct[]; pages: number }>(`/api/admin/inventory?${query}`);

  const changed = Object.entries(edits);
  const invalid = changed.some(([, { stock }]) => !/^\d+$/.test(stock));

  function edit(id: string, saved: number, value: string) {
    setEdits(({ [id]: _old, ...rest }) => (value === String(saved) ? rest : { ...rest, [id]: { stock: value, was: saved } }));
  }

  async function save() {
    const updates = changed.map(([variantId, { stock, was }]) => ({ variantId, stock: Number(stock), was }));
    const ok = await run(async () => {
      for (let i = 0; i < updates.length; i += BATCH) await api("/api/admin/inventory/bulk", { method: "PUT", body: { updates: updates.slice(i, i + BATCH) } });
    }, "Stock saved");
    if (ok) setEdits({});
    await Promise.all([state.reload(), summary.reload()]);
  }

  return (
    <Page wide title="Inventory" subtitle="Change a number and save. Orders reduce stock by themselves." actions={changed.length > 0 && <><Button variant="secondary" disabled={busy} onClick={() => setEdits({})}>Discard</Button><Button disabled={busy || invalid} onClick={save}>{busy ? "Saving…" : `Save ${changed.length} ${changed.length === 1 ? "change" : "changes"}`}</Button></>}>
      <Load state={summary}>
        {(s) => (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-6">
            <Stat label="Pieces in stock" value={s.totalStock.toLocaleString("en-US")} /><Stat label="Sizes running low" value={s.lowStock} /><Stat label="Sizes sold out" value={s.outOfStock} /><Stat label="Products" value={s.totalProducts} />
          </div>
        )}
      </Load>
      <Input label="Find a product" type="search" wrapperClass="max-w-md mb-4" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      <Tabs value={filter} onChange={(f) => { setFilter(f); setPage(1); }} options={[{ value: "all", label: "All" }, { value: "low_stock", label: "Low" }, { value: "out_of_stock", label: "Sold out" }]} />
      <Load state={state}>
        {({ products, pages }) => (
          <>
            <Table head={[{ label: "Product" }, { label: "Stock" }, { label: "Sizes and colours" }]} empty={products.length === 0 && "No products found."}>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 min-w-48"><div className="flex items-center gap-3"><Thumb url={p.images[0]?.url} /><Link href={`/products/${p.id}`} className="font-medium hover:text-varkaya-primary">{p.name}</Link></div></td>
                  <td className="p-3 whitespace-nowrap">{p.totalStock} <Badge color={STOCK[p.stockStatus].color}>{STOCK[p.stockStatus].label}</Badge></td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-3">
                      {p.variants.map((v) => {
                        const label = [v.size, v.color].filter(Boolean).join(" ") || "One size";
                        const value = edits[v.id]?.stock ?? String(v.stock);
                        return (
                          <label key={v.id} className="text-xs text-gray-600">{label}
                            <input type="number" min={0} step={1} value={value} onChange={(e) => edit(v.id, v.stock, e.target.value)} aria-label={`Stock of ${p.name}, ${label}`} className={`${inputClass} !w-20 !py-1.5 mt-1 block ${v.id in edits ? "!border-varkaya-primary bg-yellow-50" : v.stock === 0 ? "!border-red-300" : ""}`} />
                          </label>
                        );
                      })}
                      {p.variants.length === 0 && <Link href={`/products/${p.id}`} className="text-varkaya-primary underline text-xs">Add sizes and stock</Link>}
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
            <Pager page={page} pages={pages} onChange={setPage} />
          </>
        )}
      </Load>
    </Page>
  );
}
