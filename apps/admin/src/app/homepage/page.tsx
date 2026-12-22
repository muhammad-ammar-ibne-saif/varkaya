"use client";

import { Edit, ExternalLink, Trash2 } from "lucide-react";
import { useState } from "react";
import { checkFields, FormFields, toBody, Values } from "@/components/form-fields";
import { useAction } from "@/components/toast";
import { Button, buttonClass, Card, Empty, ErrorBox, IconButton, Load, Modal, MoveButtons, moveItem, Page, Select, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { storeUrl } from "@/lib/format";
import { HOMEPAGE_SECTIONS, HomepageSection, readConfig } from "@/lib/homepage-sections";
import { useLoad } from "@/lib/use-load";

const PATH = "/api/admin/content/sections";

export default function HomepageBuilderPage() {
  const state = useLoad<HomepageSection[]>(`${PATH}/homepage`);
  const { busy, run } = useAction();
  const [editing, setEditing] = useState<HomepageSection | null>(null);
  const [type, setType] = useState("text_block");
  const sections = state.data?.filter((s) => HOMEPAGE_SECTIONS[s.type]);

  async function move(from: number, to: number) {
    const list = moveItem(sections!, from, to);
    // Sections of an older version are not shown here, but they still need a place of their own.
    const rest = state.data!.filter((s) => !HOMEPAGE_SECTIONS[s.type]);
    state.setData([...list, ...rest]);
    await run(() => api(`${PATH}/homepage/reorder`, { method: "PUT", body: { order: [...list, ...rest].map((s, order) => ({ id: s.id, order })) } }));
    await state.reload();
  }

  async function change(action: () => Promise<unknown>, done: string) {
    await run(action, done);
    await state.reload();
  }

  async function add() {
    let created: HomepageSection | undefined;
    await change(async () => { created = await api<HomepageSection>(`${PATH}/homepage`, { method: "POST", body: { type } }); }, "Section added. It stays hidden until you switch it on.");
    if (created) setEditing(created);
  }

  return (
    <Page title="Homepage" subtitle="Choose what the homepage shows, in which order and with which words. Changes appear in the shop within a minute." actions={<a href={typeof window === "undefined" ? "#" : storeUrl()} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}><ExternalLink size={16} />See the homepage</a>}>
      <Load state={state}>
        {() => (
          <ul className="space-y-2 mb-6">
            {sections!.map((s, i) => {
              const { label, about } = HOMEPAGE_SECTIONS[s.type];
              const config = readConfig(s);
              const name = String(config.title || config.heading || "");
              return (
                <li key={s.id} className="bg-white rounded-lg border border-gray-200 p-3 sm:p-4 flex flex-wrap items-center gap-3">
                  <MoveButtons index={i} count={sections!.length} name={label} onMove={(to) => { if (!busy) void move(i, to); }} />
                  <div className="flex-1 min-w-40"><h2 className="text-sm font-medium">{label}</h2><p className="text-xs text-gray-600">{name || about}</p></div>
                  <Toggle label="Visible" checked={s.visible} disabled={busy} onChange={(visible) => change(() => api(`${PATH}/${s.id}`, { method: "PUT", body: { visible } }), visible ? "Section is visible" : "Section is hidden")} />
                  <IconButton label={`Edit ${label}`} onClick={() => setEditing(s)}><Edit size={16} /></IconButton>
                  <IconButton label={`Delete ${label}`} disabled={busy} className="!text-red-700" onClick={() => { if (confirm(`Delete the section “${label}” and its settings?`)) void change(() => api(`${PATH}/${s.id}`, { method: "DELETE" }), "Section deleted"); }}><Trash2 size={16} /></IconButton>
                </li>
              );
            })}
            {sections!.length === 0 && <Empty>The homepage has no sections yet.</Empty>}
          </ul>
        )}
      </Load>
      <Card title="Add a section">
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Type" wrapperClass="flex-1 min-w-48" hint={HOMEPAGE_SECTIONS[type].about} value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(HOMEPAGE_SECTIONS).map(([value, s]) => <option key={value} value={value}>{s.label}</option>)}</Select>
          <Button disabled={busy} onClick={add} className="mb-5">Add</Button>
        </div>
      </Card>
      {editing && <SectionEditor section={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await state.reload(); }} />}
    </Page>
  );
}

function SectionEditor({ section, onClose, onSaved }: { section: HomepageSection; onClose: () => void; onSaved: () => Promise<void> }) {
  const { label, about, fields } = HOMEPAGE_SECTIONS[section.type];
  const { busy, run } = useAction();
  const [values, setValues] = useState<Values>(() => readConfig(section));
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkFields(fields, values);
    setError(problem);
    if (problem) return;
    if (await run(() => api(`${PATH}/${section.id}`, { method: "PUT", body: { config: JSON.stringify(toBody(fields, values)) } }), "Section saved")) await onSaved();
  }

  return (
    <Modal title={label} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="text-sm text-gray-600 mb-5">{about} Empty fields use the standard text.</p>
        {error && <ErrorBox message={error} />}
        <FormFields fields={fields} values={values} onChange={setValues} />
        <div className="flex gap-2 mt-6"><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button><Button variant="secondary" onClick={onClose}>Cancel</Button></div>
      </form>
    </Modal>
  );
}
