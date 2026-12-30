"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { checkFields, FieldDef, FormFields, Values } from "@/components/form-fields";
import { useAction } from "@/components/toast";
import { Button, Card, ColorInput, ErrorBox, IconButton, Input, Load, Page, Select, Tabs, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/use-load";

type Settings = Record<string, unknown>;
type SizeChart = { name: string; rows: string[][]; tips: string[] };
type Tab = "brand" | "contact" | "look" | "search" | "sizes";

// These two lists must match apps/web/src/lib/site.ts
const COLORS = {
  primary: { label: "Main colour", fallback: "#5A0F14" }, background: { label: "Background", fallback: "#F1F2F0" }, dark: { label: "Dark areas and headings", fallback: "#17181A" }, gold: { label: "Accent", fallback: "#7C8284" },
  green: { label: "Second accent", fallback: "#4F5B52" }, text: { label: "Text", fallback: "#3A3D40" }, textLight: { label: "Light text", fallback: "#55595C" },
};
const FONTS = ["Hanken Grotesk", "Cormorant Garamond", "Playfair Display", "Libre Baskerville", "DM Serif Display", "Marcellus", "Lora", "Inter", "Poppins", "Montserrat", "Work Sans", "DM Sans", "Lato"];

const BRAND: FieldDef[] = [
  { key: "brand_name", label: "Shop name", required: true, max: 60 },
  { key: "tagline", label: "Tagline", max: 150, hint: "Used in search results and shared links." },
  { key: "logo_url", label: "Logo", type: "image", folder: "content", hint: "A picture with a transparent background works best." },
];
const FOOTER: FieldDef[] = [{ key: "about", label: "Text about the shop", type: "textarea", max: 500 }, { key: "note", label: "Small line at the bottom", max: 100 }];
const CONTACT: FieldDef[] = [
  { key: "email", label: "Email", max: 200 }, { key: "phone", label: "Phone", max: 40 }, { key: "whatsapp", label: "WhatsApp number", max: 40, placeholder: "0300 1234567" },
  { key: "hours", label: "Opening hours", max: 200 }, { key: "address", label: "Address", max: 300 },
];
const SOCIAL: FieldDef[] = [["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"], ["youtube", "YouTube"]].map(([key, label]) => ({ key, label, type: "link", placeholder: `https://www.${key}.com/…` }));
const SEO: FieldDef[] = [
  { key: "title", label: "Title of the homepage in Google", max: 70 }, { key: "description", label: "Description in Google", type: "textarea", max: 200, hint: "Up to about 160 letters are shown." },
  { key: "keywords", label: "Keywords, separated by commas", max: 300 }, { key: "ogImage", label: "Picture for links shared on social media", type: "image", folder: "content", hint: "1200 by 630 pixels." },
  { key: "googleVerification", label: "Google Search Console code", max: 100, hint: "Only the code itself, not the whole tag." },
];

const record = (value: unknown): Values => (value && typeof value === "object" && !Array.isArray(value) ? (value as Values) : {});
const trimmed = (fields: FieldDef[], values: Values) => Object.fromEntries(fields.map((f) => [f.key, String(values[f.key] ?? "").trim()]));

export default function SiteSettingsPage() {
  const [tab, setTab] = useState<Tab>("brand");
  const state = useLoad<Settings>("/api/admin/content/settings");
  const saved = (values: Settings) => state.setData((s) => ({ ...s, ...values }));

  return (
    <Page title="Site settings" subtitle="Changes appear in the shop within a minute.">
      <Tabs<Tab> value={tab} onChange={setTab} options={[{ value: "brand", label: "Name and logo" }, { value: "contact", label: "Contact and social media" }, { value: "look", label: "Colours and fonts" }, { value: "search", label: "Google and sharing" }, { value: "sizes", label: "Size charts" }]} />
      <Load state={state}>
        {(s) => (
          <div className="space-y-5">
            {tab === "brand" && <>
              <Group title="Shop" fields={BRAND} initial={s} build={(v) => trimmed(BRAND, v)} onSaved={saved} />
              <Group title="Footer" fields={FOOTER} initial={record(s.footer)} build={(v) => ({ footer: trimmed(FOOTER, v) })} onSaved={saved} />
            </>}
            {tab === "contact" && <>
              <Group title="Contact" about="Empty fields are not shown in the shop." fields={CONTACT} initial={record(s.contact)} build={(v) => ({ contact: trimmed(CONTACT, v) })} check={(v) => (v.email && !/^\S+@\S+\.\S+$/.test(String(v.email).trim()) ? "Please check the email address." : "")} onSaved={saved} />
              <Group title="Social media" about="Paste the full address of each profile." fields={SOCIAL} initial={record(s.social)} build={(v) => ({ social: trimmed(SOCIAL, v) })} onSaved={saved} />
            </>}
            {tab === "look" && <Look settings={s} onSaved={saved} />}
            {tab === "search" && <Group title="Google and sharing" fields={SEO} initial={record(s.seo)} build={(v) => ({ seo: trimmed(SEO, v) })} onSaved={saved} />}
            {tab === "sizes" && <SizeCharts initial={(Array.isArray(s.size_charts) ? s.size_charts : []) as SizeChart[]} onSaved={saved} />}
          </div>
        )}
      </Load>
    </Page>
  );
}

/** Saves each setting in turn and remembers the ones that worked. */
function useSave(onSaved: (values: Settings) => void) {
  const { busy, run } = useAction();
  const save = (values: Settings) => run(async () => {
    for (const [key, value] of Object.entries(values)) {
      await api(`/api/admin/content/settings/${key}`, { method: "PUT", body: { value } });
      onSaved({ [key]: value });
    }
  }, "Settings saved");
  return { busy, save };
}

function Group({ title, about, fields, initial, build, check, onSaved }: { title: string; about?: string; fields: FieldDef[]; initial: Values; build: (values: Values) => Settings; check?: (values: Values) => string; onSaved: (values: Settings) => void }) {
  const { busy, save } = useSave(onSaved);
  const [values, setValues] = useState<Values>(initial);
  const [error, setError] = useState("");
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkFields(fields, values) || check?.(values) || "";
    setError(problem);
    if (!problem) void save(build(values));
  }
  return (
    <Card title={title}>
      <form onSubmit={submit} noValidate>
        {about && <p className="text-sm text-gray-600 mb-4">{about}</p>}
        {error && <ErrorBox message={error} />}
        <FormFields fields={fields} values={values} onChange={setValues} />
        <Button type="submit" disabled={busy} className="mt-5">{busy ? "Saving…" : "Save"}</Button>
      </form>
    </Card>
  );
}

function Look({ settings, onSaved }: { settings: Settings; onSaved: (values: Settings) => void }) {
  const { busy, save } = useSave(onSaved);
  const savedColors = record(settings.colors);
  const savedFonts = record(settings.fonts);
  const defaults = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [k, c.fallback]));
  const [colors, setColors] = useState<Record<string, string>>(Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [k, typeof savedColors[k] === "string" ? (savedColors[k] as string) : c.fallback])));
  const font = (key: string, fallback: string) => (FONTS.includes(String(savedFonts[key])) ? String(savedFonts[key]) : fallback);
  const [fonts, setFonts] = useState({ heading: font("heading", "Hanken Grotesk"), body: font("body", "Hanken Grotesk") });
  const valid = Object.values(colors).every((c) => /^#[0-9a-f]{6}$/i.test(c));

  return (
    <Card title="Colours and fonts">
      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        {Object.entries(COLORS).map(([key, c]) => <ColorInput key={key} label={c.label} value={colors[key]} onChange={(v) => setColors({ ...colors, [key]: v })} />)}
        {([["heading", "Font of headings"], ["body", "Font of text"]] as const).map(([key, label]) => <Select key={key} label={label} value={fonts[key]} onChange={(e) => setFonts({ ...fonts, [key]: e.target.value })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</Select>)}
      </div>
      <div className="rounded border border-gray-200 p-5 mb-5" style={{ background: colors.background, color: colors.text }}>
        <p className="text-xl mb-1" style={{ color: colors.dark }}>How it looks</p><p className="text-sm mb-1">This is normal text.</p><p className="text-sm mb-3" style={{ color: colors.textLight }}>This is light text.</p>
        <span className="inline-block px-4 py-2 text-sm" style={{ background: colors.primary, color: colors.background }}>Button</span>
      </div>
      {!valid && <ErrorBox message="Colours need the form #7B2332." />}
      <div className="flex gap-2"><Button disabled={busy || !valid} onClick={() => save({ colors, fonts })}>{busy ? "Saving…" : "Save"}</Button><Button variant="secondary" onClick={() => { setColors(defaults); setFonts({ heading: "Cormorant Garamond", body: "Inter" }); }}>Back to the original look</Button></div>
    </Card>
  );
}

const toText = (c: SizeChart) => ({ name: c.name, rows: c.rows.map((r) => r.join(", ")).join("\n"), tips: c.tips.join("\n") });
const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

function SizeCharts({ initial, onSaved }: { initial: SizeChart[]; onSaved: (values: Settings) => void }) {
  const { busy, save } = useSave(onSaved);
  const [charts, setCharts] = useState(() => initial.map(toText));
  const [error, setError] = useState("");
  const set = (i: number, data: Partial<ReturnType<typeof toText>>) => setCharts(charts.map((c, j) => (j === i ? { ...c, ...data } : c)));

  function submit() {
    const parsed = charts.map((c) => ({ name: c.name.trim(), rows: lines(c.rows).map((l) => l.split(",").map((cell) => cell.trim())), tips: lines(c.tips) }));
    let problem = "";
    for (const c of parsed) {
      if (!c.name) problem = "Every chart needs a name.";
      else if (c.rows.length < 2) problem = `“${c.name}” needs a first line with the headings and at least one size.`;
      else {
        const wrong = c.rows.find((r) => r.length !== c.rows[0].length);
        if (wrong) problem = `In “${c.name}”, the line “${wrong.join(", ")}” has ${wrong.length} values, but there are ${c.rows[0].length} headings.`;
      }
      if (problem) break;
    }
    setError(problem);
    if (!problem) void save({ size_charts: parsed });
  }

  return (
    <>
      {error && <ErrorBox message={error} />}
      {charts.map((c, i) => (
        <Card key={i} title={c.name || "New chart"} actions={<IconButton label={`Delete the chart ${c.name}`} className="!text-red-700" onClick={() => { if (confirm(`Delete the chart “${c.name}”?`)) setCharts(charts.filter((_, j) => j !== i)); }}><Trash2 size={16} /></IconButton>}>
          <div className="space-y-4">
            <Input label="Name" maxLength={50} value={c.name} onChange={(e) => set(i, { name: e.target.value })} />
            <Textarea label="Sizes in inches" rows={8} className="font-mono" hint="The first line holds the headings. Then one line for each size, with commas between the values." value={c.rows} onChange={(e) => set(i, { rows: e.target.value })} />
            <Textarea label="Measuring tips, one per line" rows={5} value={c.tips} onChange={(e) => set(i, { tips: e.target.value })} />
          </div>
        </Card>
      ))}
      <div className="flex gap-2"><Button disabled={busy} onClick={submit}>{busy ? "Saving…" : "Save size charts"}</Button><Button variant="secondary" onClick={() => setCharts([...charts, { name: "", rows: "Size, Bust, Waist, Hips\n", tips: "" }])}><Plus size={14} />Add chart</Button></div>
    </>
  );
}
