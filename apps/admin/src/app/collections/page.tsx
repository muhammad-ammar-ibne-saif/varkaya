"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { EntityManager } from "@/components/entity-manager";
import { useAction } from "@/components/toast";
import { Badge, Button, Empty, IconButton, Input, Load, Modal, MoveButtons, moveItem } from "@/components/ui";
import { api } from "@/lib/api";
import { plural } from "@/lib/format";
import { Loaded, useDebounced, useLoad } from "@/lib/use-load";

type Collection = { id: string; name: string; slug: string; imageUrl: string | null; featured: boolean; order: number; _count: { products: number } };
type Product = { id: string; name: string; status: string };

export default function CollectionsPage() {
  const [open, setOpen] = useState<{ item: Collection; reload: () => Promise<void> } | null>(null);
  return (
    <>
      <EntityManager<Collection>
        title="Collections" subtitle="Groups of products with their own page in the shop." singular="collection"
        path="/api/admin/content/collections" nameKey="name" addressPrefix="/collections/" imageKey="imageUrl" reorder
        toggle={{ key: "featured", label: "Featured" }}
        fields={[
          { key: "name", label: "Name", required: true, max: 100 },
          { key: "imageUrl", label: "Picture", type: "image", folder: "collections" },
          { key: "description", label: "Description", type: "textarea", max: 1000 },
          { key: "featured", label: "Featured", type: "toggle", hint: "The homepage can show featured collections only" },
        ]}
        describe={(c) => plural(c._count.products, "product")}
        deleteNote={() => "The products in it are not deleted."}
        rowActions={(item, reload) => <Button variant="secondary" className="!py-1.5" onClick={() => setOpen({ item, reload })}>Products</Button>}
      />
      {open && <ProductPicker collection={open.item} onClose={() => setOpen(null)} onSaved={async () => { setOpen(null); await open.reload(); }} />}
    </>
  );
}

function ProductPicker({ collection, onClose, onSaved }: { collection: Collection; onClose: () => void; onSaved: () => Promise<void> }) {
  const path = `/api/admin/content/collections/${collection.id}/products`;
  const chosen = useLoad<Product[]>(path);
  const { busy, run } = useAction();

  async function save(list: Product[]) {
    if (await run(() => api(path, { method: "PUT", body: { productIds: list.map((p) => p.id) } }), "Collection saved")) await onSaved();
  }

  return (
    <Modal title={`Products in ${collection.name}`} onClose={onClose} wide>
      <Load state={chosen}>
        {(list) => (
          <>
            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-medium mb-3">In this collection ({list.length})</h3>
                {list.length === 0 && <Empty>No products yet.</Empty>}
                <ul className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                  {list.map((p, i) => (
                    <li key={p.id} className="flex items-center gap-2 py-1.5 text-sm">
                      <MoveButtons index={i} count={list.length} name={p.name} onMove={(to) => chosen.setData(moveItem(list, i, to))} />
                      <span className="flex-1">{p.name} {p.status !== "published" && <Badge>Not published</Badge>}</span>
                      <IconButton label={`Remove ${p.name}`} onClick={() => chosen.setData(list.filter((x) => x.id !== p.id))} className="!text-red-700"><Trash2 size={16} /></IconButton>
                    </li>
                  ))}
                </ul>
              </div>
              <Finder chosen={chosen} />
            </div>
            <div className="flex gap-2 mt-6"><Button disabled={busy} onClick={() => save(list)}>{busy ? "Saving…" : "Save"}</Button><Button variant="secondary" onClick={onClose}>Cancel</Button></div>
          </>
        )}
      </Load>
    </Modal>
  );
}

function Finder({ chosen }: { chosen: Loaded<Product[]> }) {
  const [search, setSearch] = useState("");
  const found = useLoad<{ products: Product[] }>(`/api/admin/products?${new URLSearchParams({ search: useDebounced(search.trim()), limit: "20" })}`);
  return (
    <div>
      <Input label="Add a product" type="search" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Load state={found}>
        {({ products }) => {
          const rest = products.filter((p) => !chosen.data?.some((c) => c.id === p.id));
          return rest.length === 0 ? <Empty>No other products found.</Empty> : (
            <ul className="divide-y divide-gray-100 max-h-72 overflow-y-auto mt-2">
              {rest.map((p) => <li key={p.id} className="flex items-center gap-2 py-1.5 text-sm"><span className="flex-1">{p.name}</span><IconButton label={`Add ${p.name}`} onClick={() => chosen.setData((list) => [...(list ?? []), p])}><Plus size={16} /></IconButton></li>)}
            </ul>
          );
        }}
      </Load>
    </div>
  );
}
