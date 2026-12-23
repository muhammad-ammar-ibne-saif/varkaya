"use client";

import { Plus, Trash2 } from "lucide-react";
import { useId } from "react";
import { Button, IconButton, ImageInput, Input, inputClass, Select, Textarea, Toggle } from "./ui";

export type Values = Record<string, unknown>;

export interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "toggle" | "image" | "link" | "select" | "date" | "items" | "cards";
  hint?: string;
  placeholder?: string;
  required?: boolean;
  max?: number;
  min?: number;
  /** What the shop uses while nothing is saved. */
  fallback?: boolean;
  options?: { value: string; label: string }[];
  /** Upload folder for pictures. */
  folder?: string;
  /** What a card can have besides its title and text. */
  parts?: ("image" | "link" | "products")[];
}

const LINKS = ["/products", "/products?sort=newest", "/products?sort=popular", "/products?sale=true", "/products?tryon=true", "/collections", "/custom-tailoring", "/size-guide", "/about", "/contact", "/faqs", "/shipping", "/refund", "/custom-order-policy", "/track-order"];
export const isLink = (value: string) => /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(value);

/** Draws a form from a list of fields, so every editor looks and behaves the same. */
export function FormFields({ fields, values, onChange }: { fields: FieldDef[]; values: Values; onChange: (values: Values) => void }) {
  return <div className="space-y-4">{fields.map((f) => <Field key={f.key} field={f} value={values[f.key]} onChange={(v) => onChange({ ...values, [f.key]: v })} />)}</div>;
}

function Field({ field: f, value, onChange }: { field: FieldDef; value: unknown; onChange: (value: unknown) => void }) {
  const listId = useId();
  const text = value === null || value === undefined ? "" : String(value);
  const common = { label: f.required ? `${f.label} *` : f.label, hint: f.hint, placeholder: f.placeholder, required: f.required, value: text };
  const change = (e: { target: { value: string } }) => onChange(e.target.value);

  switch (f.type) {
    case "textarea": return <Textarea {...common} rows={4} maxLength={f.max} onChange={change} />;
    case "number": return <Input {...common} type="number" min={f.min ?? 0} max={f.max} step="any" onChange={change} />;
    case "date": return <Input {...common} type="date" onChange={change} />;
    case "select": return <Select label={common.label} hint={f.hint} value={text} onChange={change}>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>;
    case "toggle": return <Toggle label={f.label} hint={f.hint} checked={typeof value === "boolean" ? value : !!f.fallback} onChange={onChange} />;
    case "image": return <ImageInput label={common.label} hint={f.hint} folder={f.folder ?? "content"} value={text} onChange={onChange} />;
    case "link": return <><Input {...common} list={listId} maxLength={500} placeholder={f.placeholder ?? "/products"} onChange={change} /><datalist id={listId}>{LINKS.map((l) => <option key={l} value={l} />)}</datalist></>;
    case "items": return <Items label={f.label} hint={f.hint} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    case "cards": return <Cards field={f} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    default: return <Input {...common} maxLength={f.max ?? 300} onChange={change} />;
  }
}

type Card = { title?: string; text?: string; image?: string; link?: string; products?: string };

function Cards({ field: f, value, onChange }: { field: FieldDef; value: Card[]; onChange: (value: unknown) => void }) {
  const set = (i: number, data: Card) => onChange(value.map((card, j) => (j === i ? { ...card, ...data } : card)));
  const has = (part: "image" | "link" | "products") => f.parts?.includes(part);
  return (
    <fieldset>
      <legend className="text-xs font-medium text-gray-600 mb-1.5">{f.label}</legend>
      <div className="space-y-3">
        {value.map((card, i) => (
          <div key={i} className="border border-gray-200 rounded p-3 space-y-3">
            <div className="flex items-center justify-between"><span className="text-xs text-gray-600">Card {i + 1}</span><IconButton label={`Remove card ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="!text-red-700"><Trash2 size={16} /></IconButton></div>
            <Input label="Title" maxLength={100} value={card.title ?? ""} onChange={(e) => set(i, { title: e.target.value })} />
            <Input label="Text" maxLength={300} value={card.text ?? ""} onChange={(e) => set(i, { text: e.target.value })} />
            {has("image") && <ImageInput label="Picture" folder={f.folder ?? "content"} value={card.image ?? ""} onChange={(image) => set(i, { image: String(image ?? "") })} />}
            {has("link") && <Input label="Link" maxLength={500} placeholder="/products?category=tops" value={card.link ?? ""} onChange={(e) => set(i, { link: e.target.value })} />}
            {has("products") && <Input label="Products of this outfit" maxLength={600} placeholder="line-shirt, straight-trouser" hint="The last part of each product's web address, separated by commas." value={card.products ?? ""} onChange={(e) => set(i, { products: e.target.value })} />}
          </div>
        ))}
      </div>
      <Button variant="secondary" className="mt-2 !py-1.5" disabled={value.length >= 12} onClick={() => onChange([...value, { title: "", text: "" }])}><Plus size={14} />Add card</Button>
      {f.hint && <p className="text-xs text-gray-500 mt-1">{f.hint}</p>}
    </fieldset>
  );
}

function Items({ label, hint, value, onChange }: { label: string; hint?: string; value: { title: string; text: string }[]; onChange: (value: unknown) => void }) {
  const set = (i: number, data: object) => onChange(value.map((item, j) => (j === i ? { ...item, ...data } : item)));
  return (
    <fieldset>
      <legend className="text-xs font-medium text-gray-600 mb-1.5">{label}</legend>
      <div className="space-y-2">
        {value.map((item, i) => (
          <div key={i} className="flex gap-2 items-start">
            <div className="flex-1 grid sm:grid-cols-2 gap-2">
              <input aria-label={`Title ${i + 1}`} placeholder="Title" maxLength={100} value={item.title} onChange={(e) => set(i, { title: e.target.value })} className={inputClass} />
              <input aria-label={`Text ${i + 1}`} placeholder="Text" maxLength={300} value={item.text} onChange={(e) => set(i, { text: e.target.value })} className={inputClass} />
            </div>
            <IconButton label={`Remove item ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="!text-red-700"><Trash2 size={16} /></IconButton>
          </div>
        ))}
      </div>
      <Button variant="secondary" className="mt-2 !py-1.5" disabled={value.length >= 12} onClick={() => onChange([...value, { title: "", text: "" }])}><Plus size={14} />Add item</Button>
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </fieldset>
  );
}

/** Returns the first problem, or an empty string. */
export function checkFields(fields: FieldDef[], values: Values): string {
  for (const f of fields) {
    const text = String(values[f.key] ?? "").trim();
    if (f.required && !text) return `Please fill in “${f.label}”.`;
    if (f.type === "link" && text && !isLink(text)) return `“${f.label}” must start with / or https://`;
    if (f.type === "cards" && Array.isArray(values[f.key])) {
      const wrong = (values[f.key] as Card[]).find((c) => c.link?.trim() && !isLink(c.link.trim()));
      if (wrong) return `The link of “${wrong.title || "a card"}” must start with / or https://`;
    }
    if (f.type === "number" && text) {
      const n = Number(text);
      if (!Number.isFinite(n) || n < (f.min ?? 0) || (f.max !== undefined && n > f.max)) return `“${f.label}” must be a number from ${f.min ?? 0}${f.max !== undefined ? ` to ${f.max}` : ""}.`;
    }
  }
  return "";
}

/** Turns what was typed into what the API stores: numbers as numbers, empty fields as null. */
export function toBody(fields: FieldDef[], values: Values): Values {
  return Object.fromEntries(fields.map((f) => {
    const value = values[f.key];
    if (f.type === "toggle") return [f.key, typeof value === "boolean" ? value : !!f.fallback];
    if (f.type === "items" || f.type === "cards") return [f.key, value ?? []];
    const text = String(value ?? "").trim();
    if (!text) return [f.key, null];
    return [f.key, f.type === "number" ? Number(text) : text];
  }));
}
