"use client";

import { Edit, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { checkFields, FieldDef, FormFields, Values } from "@/components/form-fields";
import { useAction } from "@/components/toast";
import { Button, Empty, ErrorBox, IconButton, Load, Modal, MoveButtons, moveItem, Page, Tabs, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/use-load";

interface Item { id: string; label: string; href: string; order: number; location: string; parentId: string | null; visible: boolean }
type Location = "header" | "mobile" | "footer";

const PATH = "/api/admin/content/navigation";
const FIELDS: FieldDef[] = [{ key: "label", label: "Text", required: true, max: 60 }, { key: "href", label: "Link", type: "link", required: true }];
const ABOUT: Record<Location, string> = {
  header: "Links at the top of the shop. Without any, the shop shows New in, Clothing, Collections and Our story. The link to /products lists your categories by itself, unless you give it links of its own.",
  mobile: "Links in the menu on phones.",
  footer: "An entry with links below it becomes a column with that title. Other entries are listed under “Explore”.",
};

export default function NavigationPage() {
  const state = useLoad<Item[]>(`${PATH}/all`);
  const { busy, run } = useAction();
  const [location, setLocation] = useState<Location>("header");
  const [editing, setEditing] = useState<{ item?: Item; parentId: string | null; order: number } | null>(null);
  const items = (parentId: string | null) => state.data!.filter((i) => i.parentId === parentId && (parentId || i.location === location));

  async function change(action: () => Promise<unknown>, done?: string) {
    await run(action, done);
    await state.reload();
  }

  const reorder = (list: Item[]) => change(async () => {
    for (const [order, item] of list.entries()) if (item.order !== order) await api(`${PATH}/${item.id}`, { method: "PUT", body: { order } });
  });

  function remove(item: Item) {
    const children = items(item.id);
    if (!confirm(children.length ? `Delete “${item.label}” and the ${children.length} links below it?` : `Delete “${item.label}”?`)) return;
    void change(async () => { for (const i of [...children, item]) await api(`${PATH}/${i.id}`, { method: "DELETE" }); }, "Deleted");
  }

  function List({ parentId }: { parentId: string | null }) {
    const list = items(parentId);
    return (
      <ul className={parentId ? "ml-6 mt-2 space-y-2" : "space-y-3"}>
        {list.map((item, i) => (
          <li key={item.id}>
            <div className="bg-white rounded-lg border border-gray-200 p-3 flex flex-wrap items-center gap-2">
              <MoveButtons index={i} count={list.length} name={item.label} onMove={(to) => { if (!busy) void reorder(moveItem(list, i, to)); }} />
              <div className="flex-1 min-w-32 text-sm"><span className="font-medium">{item.label}</span><span className="block text-xs text-gray-600 break-all">{item.href}</span></div>
              <Toggle label="Visible" checked={item.visible} disabled={busy} onChange={(visible) => change(() => api(`${PATH}/${item.id}`, { method: "PUT", body: { visible } }), "Saved")} />
              {!parentId && location !== "mobile" && <IconButton label={`Add a link below ${item.label}`} onClick={() => setEditing({ parentId: item.id, order: items(item.id).length })}><Plus size={16} /></IconButton>}
              <IconButton label={`Edit ${item.label}`} onClick={() => setEditing({ item, parentId, order: item.order })}><Edit size={16} /></IconButton>
              <IconButton label={`Delete ${item.label}`} disabled={busy} onClick={() => remove(item)} className="!text-red-700"><Trash2 size={16} /></IconButton>
            </div>
            {!parentId && items(item.id).length > 0 && List({ parentId: item.id })}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Page title="Menus" subtitle="The links in the header, the phone menu and the footer." actions={<Button disabled={!state.data} onClick={() => setEditing({ parentId: null, order: items(null).length })}><Plus size={16} />Add link</Button>}>
      <Tabs<Location> value={location} onChange={setLocation} options={[{ value: "header", label: "Header" }, { value: "mobile", label: "Phone menu" }, { value: "footer", label: "Footer" }]} />
      <p className="text-sm text-gray-600 mb-4">{ABOUT[location]}</p>
      <Load state={state}>{() => items(null).length === 0 ? <Empty>No links yet, so the shop shows its standard menu here.</Empty> : List({ parentId: null })}</Load>
      {editing && <Editor {...editing} location={location} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await state.reload(); }} />}
    </Page>
  );
}

function Editor({ item, parentId, order, location, onClose, onSaved }: { item?: Item; parentId: string | null; order: number; location: Location; onClose: () => void; onSaved: () => Promise<void> }) {
  const { busy, run } = useAction();
  const [values, setValues] = useState<Values>({ label: item?.label, href: item?.href });
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkFields(FIELDS, values);
    setError(problem);
    if (problem) return;
    const text = { label: String(values.label).trim(), href: String(values.href).trim() };
    if (await run(() => api(item ? `${PATH}/${item.id}` : PATH, { method: item ? "PUT" : "POST", body: item ? text : { ...text, parentId, order, location, visible: true } }), "Saved")) await onSaved();
  }
  return (
    <Modal title={item ? "Edit link" : "Add link"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {error && <ErrorBox message={error} />}
        <FormFields fields={FIELDS} values={values} onChange={setValues} />
        <div className="flex gap-2 mt-6"><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button><Button variant="secondary" onClick={onClose}>Cancel</Button></div>
      </form>
    </Modal>
  );
}
