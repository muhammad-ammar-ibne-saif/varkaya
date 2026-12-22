"use client";

import { useState } from "react";
import { checkFields, FieldDef, FormFields, toBody, Values } from "@/components/form-fields";
import { useAction } from "@/components/toast";
import { Button, Card, ColorInput, ErrorBox, Load, Page } from "@/components/ui";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/use-load";

interface Bar { id: string; text: string; link: string | null; backgroundColor: string; textColor: string; visible: boolean }

const FIELDS: FieldDef[] = [
  { key: "visible", label: "Show the bar", type: "toggle" },
  { key: "text", label: "Text", max: 200, placeholder: "Free delivery on orders over Rs. 5,000" },
  { key: "link", label: "Link (optional)", type: "link" },
];
const isColor = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

export default function AnnouncementPage() {
  const state = useLoad<Bar>("/api/admin/content/announcement");
  return <Page title="Announcement bar" subtitle="One line of text at the very top of every page of the shop."><Load state={state}>{(bar) => <Editor bar={bar} />}</Load></Page>;
}

function Editor({ bar }: { bar: Bar }) {
  const { busy, run } = useAction();
  const [values, setValues] = useState<Values>({ ...bar });
  const [colors, setColors] = useState({ backgroundColor: bar.backgroundColor, textColor: bar.textColor });
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkFields(FIELDS, values) || (values.visible && !String(values.text ?? "").trim() ? "Enter a text, or switch the bar off." : "") || (isColor(colors.backgroundColor) && isColor(colors.textColor) ? "" : "Colours need the form #7B2332.");
    setError(problem);
    if (problem) return;
    const body = toBody(FIELDS, values);
    await run(() => api(`/api/admin/content/announcement/${bar.id}`, { method: "PUT", body: { ...body, text: body.text ?? "", ...colors } }), "Announcement saved");
  }

  return (
    <Card>
      <form onSubmit={save} noValidate className="space-y-4">
        {error && <ErrorBox message={error} />}
        <div className="rounded px-4 py-2 text-center text-xs min-h-8" style={{ background: colors.backgroundColor, color: colors.textColor }}>{String(values.text ?? "") || "Your text appears here"}</div>
        <FormFields fields={FIELDS} values={values} onChange={setValues} />
        <div className="grid sm:grid-cols-2 gap-4"><ColorInput label="Background" value={colors.backgroundColor} onChange={(v) => setColors({ ...colors, backgroundColor: v })} /><ColorInput label="Text colour" value={colors.textColor} onChange={(v) => setColors({ ...colors, textColor: v })} /></div>
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      </form>
    </Card>
  );
}
