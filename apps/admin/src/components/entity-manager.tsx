"use client";

import { Edit, Plus, Trash2 } from "lucide-react";
import { ReactNode, useState } from "react";
import { api } from "@/lib/api";
import { slugify } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { checkFields, FieldDef, FormFields, toBody, Values } from "./form-fields";
import { useAction } from "./toast";
import { Button, Empty, ErrorBox, IconButton, Load, Modal, MoveButtons, moveItem, Page, Thumb, Toggle } from "./ui";

type Entity = Values & { id: string; order?: number };

interface Props<T extends Entity> {
  title: string;
  subtitle: string;
  /** What one of them is called, in small letters. */
  singular: string;
  path: string;
  fields: FieldDef[];
  /** The field that names an entry. */
  nameKey: string;
  /** Start of the shop address, such as "/collections/". Adds a web address field that follows the name. */
  addressPrefix?: string;
  imageKey?: string;
  toggle?: { key: string; label: string };
  reorder?: boolean;
  defaults?: Values;
  describe?: (item: T) => ReactNode;
  deleteNote?: (item: T) => string;
  rowActions?: (item: T, reload: () => Promise<void>) => ReactNode;
  toForm?: (item: T) => Values;
  /** An extra check for rules that involve more than one field. */
  check?: (values: Values) => string;
}

/** A list with add, edit, delete, order and an on/off switch. Used for everything that is managed as a simple list. */
export function EntityManager<T extends Entity>(props: Props<T>) {
  const { title, subtitle, singular, path, nameKey, toggle } = props;
  const state = useLoad<T[]>(path);
  const { busy, run } = useAction();
  const [editing, setEditing] = useState<T | "new" | null>(null);

  async function move(from: number, to: number) {
    const list = moveItem(state.data!, from, to);
    state.setData(list);
    await run(async () => {
      for (const [order, item] of list.entries()) if (item.order !== order) await api(`${path}/${item.id}`, { method: "PUT", body: { order } });
    });
    await state.reload();
  }

  async function remove(item: T) {
    if (!confirm(`Delete “${item[nameKey]}”? ${props.deleteNote?.(item) ?? "This cannot be undone."}`)) return;
    await run(() => api(`${path}/${item.id}`, { method: "DELETE" }), "Deleted");
    await state.reload();
  }

  async function switchTo(item: T, on: boolean) {
    await run(() => api(`${path}/${item.id}`, { method: "PUT", body: { [toggle!.key]: on } }), "Saved");
    await state.reload();
  }

  return (
    <Page title={title} subtitle={subtitle} actions={<Button onClick={() => setEditing("new")}><Plus size={16} />Add {singular}</Button>}>
      <Load state={state}>
        {(list) => list.length === 0 ? <Empty>Nothing here yet. Add the first {singular}.</Empty> : (
          <ul className="space-y-3">
            {list.map((item, i) => {
              const name = String(item[nameKey]);
              return (
                <li key={item.id} className="bg-white rounded-lg border border-gray-200 p-3 sm:p-4 flex flex-wrap items-center gap-3">
                  {props.reorder && <MoveButtons index={i} count={list.length} name={name} onMove={(to) => { if (!busy) void move(i, to); }} />}
                  {props.imageKey && <Thumb url={item[props.imageKey] as string | null} className="w-16 h-16" />}
                  <div className="flex-1 min-w-40"><h2 className="text-sm font-medium break-words">{name}</h2>{props.describe && <div className="text-xs text-gray-600 mt-0.5">{props.describe(item)}</div>}</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {toggle && <Toggle label={toggle.label} checked={!!item[toggle.key]} disabled={busy} onChange={(on) => switchTo(item, on)} />}
                    {props.rowActions?.(item, state.reload)}
                    <IconButton label={`Edit ${name}`} onClick={() => setEditing(item)}><Edit size={16} /></IconButton>
                    <IconButton label={`Delete ${name}`} disabled={busy} onClick={() => remove(item)} className="!text-red-700"><Trash2 size={16} /></IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Load>
      {editing && <Editor {...props} item={editing === "new" ? null : editing} order={state.data?.length ?? 0} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await state.reload(); }} />}
    </Page>
  );
}

function Editor<T extends Entity>({ item, order, onClose, onSaved, ...props }: Props<T> & { item: T | null; order: number; onClose: () => void; onSaved: () => Promise<void> }) {
  const { path, singular, nameKey, addressPrefix } = props;
  const { busy, run } = useAction();
  const [values, setValues] = useState<Values>(() => (item ? props.toForm?.(item) ?? item : props.defaults ?? {}));
  const [slugEdited, setSlugEdited] = useState(!!item);
  const [error, setError] = useState("");

  const slugField: FieldDef = { key: "slug", label: "Web address", required: true, hint: item && values.slug !== item.slug ? "Old links to this page will stop working." : `${addressPrefix}${values.slug ?? ""}` };
  const fields = addressPrefix ? props.fields.flatMap((f) => (f.key === nameKey ? [f, slugField] : [f])) : props.fields;

  function change(next: Values) {
    if (addressPrefix && next.slug !== values.slug) setSlugEdited(true);
    else if (addressPrefix && !slugEdited) next = { ...next, slug: slugify(String(next[nameKey] ?? "")) };
    setValues(next);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    let problem = checkFields(fields, values) || props.check?.(values) || "";
    if (!problem && addressPrefix && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(values.slug).trim())) problem = "The web address may only contain small letters, numbers and dashes.";
    setError(problem);
    if (problem) return;
    const body = { ...toBody(fields, values), ...(!item && props.reorder && { order }) };
    if (await run(() => api(item ? `${path}/${item.id}` : path, { method: item ? "PUT" : "POST", body }), "Saved")) await onSaved();
  }

  return (
    <Modal title={item ? `Edit ${singular}` : `Add ${singular}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {error && <ErrorBox message={error} />}
        <FormFields fields={fields} values={values} onChange={change} />
        <div className="flex gap-2 mt-6"><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button><Button variant="secondary" onClick={onClose}>Cancel</Button></div>
      </form>
    </Modal>
  );
}
