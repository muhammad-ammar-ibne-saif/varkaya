"use client";

import { Edit, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { checkFields, FieldDef, FormFields, toBody, Values } from "@/components/form-fields";
import { useAction } from "@/components/toast";
import { Button, Card, Empty, ErrorBox, IconButton, Load, Modal, MoveButtons, moveItem, Page } from "@/components/ui";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/use-load";

interface Entry { id: string; question: string; answer: string; order: number }
interface Category { id: string; name: string; order: number; items: Entry[] }
type Editing = { title: string; path: string; method: "POST" | "PUT"; fields: FieldDef[]; values: Values; extra?: Values };

const PATH = "/api/admin/content/faqs";
const GROUP: FieldDef[] = [{ key: "name", label: "Name", required: true, max: 100, placeholder: "Orders and delivery" }];
const ENTRY: FieldDef[] = [{ key: "question", label: "Question", required: true, max: 300 }, { key: "answer", label: "Answer", type: "textarea", required: true, max: 3000 }];

export default function FaqsPage() {
  const state = useLoad<Category[]>(PATH);
  const { busy, run } = useAction();
  const [editing, setEditing] = useState<Editing | null>(null);

  async function change(action: () => Promise<unknown>, done?: string) {
    await run(action, done);
    await state.reload();
  }

  const reorder = (kind: "categories" | "entries", list: { id: string; order: number }[]) =>
    change(async () => {
      for (const [order, item] of list.entries()) if (item.order !== order) await api(`${PATH}/${kind}/${item.id}`, { method: "PUT", body: { order } });
    });

  return (
    <Page title="FAQs" subtitle="Questions and answers on the FAQ page of the shop, in groups." actions={<Button onClick={() => setEditing({ title: "Add group", path: `${PATH}/categories`, method: "POST", fields: GROUP, values: {}, extra: { order: state.data?.length ?? 0 } })}><Plus size={16} />Add group</Button>}>
      <Load state={state}>
        {(groups) => groups.length === 0 ? <Empty>No questions yet. Add a group first.</Empty> : (
          <div className="space-y-5">
            {groups.map((g, i) => (
              <Card key={g.id} title={g.name} actions={
                <div className="flex items-center">
                  <MoveButtons index={i} count={groups.length} name={g.name} onMove={(to) => { if (!busy) void reorder("categories", moveItem(groups, i, to)); }} />
                  <IconButton label={`Rename ${g.name}`} onClick={() => setEditing({ title: "Rename group", path: `${PATH}/categories/${g.id}`, method: "PUT", fields: GROUP, values: { name: g.name } })}><Edit size={16} /></IconButton>
                  <IconButton label={`Delete ${g.name}`} disabled={busy} className="!text-red-700" onClick={() => { if (confirm(`Delete “${g.name}” and its ${g.items.length} questions? This cannot be undone.`)) void change(() => api(`${PATH}/categories/${g.id}`, { method: "DELETE" }), "Group deleted"); }}><Trash2 size={16} /></IconButton>
                </div>
              }>
                <ul className="divide-y divide-gray-100">
                  {g.items.map((q, j) => (
                    <li key={q.id} className="py-3 flex items-start gap-2 text-sm">
                      <MoveButtons index={j} count={g.items.length} name={q.question} onMove={(to) => { if (!busy) void reorder("entries", moveItem(g.items, j, to)); }} />
                      <div className="flex-1 min-w-0"><h3 className="font-medium break-words">{q.question}</h3><p className="text-gray-700 whitespace-pre-line break-words">{q.answer}</p></div>
                      <IconButton label={`Edit ${q.question}`} onClick={() => setEditing({ title: "Edit question", path: `${PATH}/entries/${q.id}`, method: "PUT", fields: ENTRY, values: { question: q.question, answer: q.answer } })}><Edit size={16} /></IconButton>
                      <IconButton label={`Delete ${q.question}`} disabled={busy} className="!text-red-700" onClick={() => { if (confirm(`Delete “${q.question}”?`)) void change(() => api(`${PATH}/entries/${q.id}`, { method: "DELETE" }), "Question deleted"); }}><Trash2 size={16} /></IconButton>
                    </li>
                  ))}
                </ul>
                <Button variant="secondary" className="mt-3 !py-1.5" onClick={() => setEditing({ title: "Add question", path: `${PATH}/entries`, method: "POST", fields: ENTRY, values: {}, extra: { categoryId: g.id, order: g.items.length } })}><Plus size={14} />Add question</Button>
              </Card>
            ))}
          </div>
        )}
      </Load>
      {editing && <Editor {...editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await state.reload(); }} />}
    </Page>
  );
}

function Editor({ title, path, method, fields, values: initial, extra, onClose, onSaved }: Editing & { onClose: () => void; onSaved: () => Promise<void> }) {
  const { busy, run } = useAction();
  const [values, setValues] = useState(initial);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkFields(fields, values);
    setError(problem);
    if (!problem && await run(() => api(path, { method, body: { ...toBody(fields, values), ...extra } }), "Saved")) await onSaved();
  }
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {error && <ErrorBox message={error} />}
        <FormFields fields={fields} values={values} onChange={setValues} />
        <div className="flex gap-2 mt-6"><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button><Button variant="secondary" onClick={onClose}>Cancel</Button></div>
      </form>
    </Modal>
  );
}
