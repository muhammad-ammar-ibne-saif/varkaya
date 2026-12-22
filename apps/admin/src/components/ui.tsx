"use client";

import { ChevronDown, ChevronUp, Loader2, Upload, X } from "lucide-react";
import { ComponentProps, ReactNode, useEffect, useId, useRef } from "react";
import type { Loaded } from "@/lib/use-load";
import { imageUrl } from "@/lib/format";
import { uploadFile } from "@/lib/upload";
import { useAction } from "./toast";

export function Page({ title, subtitle, actions, wide, children }: { title: string; subtitle?: ReactNode; actions?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`p-4 sm:p-8 ${wide ? "max-w-7xl" : "max-w-4xl"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">{title}</h1>
          {subtitle && <p className="text-sm text-gray-600 mt-1">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Card({ title, actions, className = "", children }: { title?: string; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`bg-white rounded-lg border border-gray-200 p-4 sm:p-6 ${className}`}>
      {(title || actions) && <div className="flex flex-wrap items-center justify-between gap-3 mb-4">{title && <h2 className="font-medium text-varkaya-dark">{title}</h2>}{actions}</div>}
      {children}
    </section>
  );
}

const VARIANTS = {
  primary: "bg-varkaya-primary text-white hover:opacity-90",
  secondary: "bg-white border border-gray-300 text-gray-700 hover:border-gray-400",
  danger: "bg-white border border-red-200 text-red-700 hover:bg-red-50",
};

export function buttonClass(variant: keyof typeof VARIANTS = "primary") {
  return `inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm rounded transition disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]}`;
}

export function Button({ variant, className = "", ...props }: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return <button type="button" {...props} className={`${buttonClass(variant)} ${className}`} />;
}

/** Needs a label because there is only a picture to see. */
export function IconButton({ label, className = "", ...props }: ComponentProps<"button"> & { label: string }) {
  return <button type="button" title={label} aria-label={label} {...props} className={`p-2 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent ${className}`} />;
}

export const inputClass = "w-full px-3 py-2.5 bg-white border border-gray-300 rounded text-sm focus:outline-none focus:border-varkaya-primary focus:ring-1 focus:ring-varkaya-primary disabled:bg-gray-50 disabled:text-gray-500";

function Labelled({ id, label, hint, className = "", children }: { id: string; label: string; hint?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-xs font-medium text-gray-600 mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}

type FieldProps = { label: string; hint?: ReactNode; wrapperClass?: string };

export function Input({ label, hint, wrapperClass, className = "", ...props }: ComponentProps<"input"> & FieldProps) {
  const id = useId();
  return <Labelled id={id} label={label} hint={hint} className={wrapperClass}><input id={id} {...props} className={`${inputClass} ${className}`} /></Labelled>;
}

export function Textarea({ label, hint, wrapperClass, className = "", ...props }: ComponentProps<"textarea"> & FieldProps) {
  const id = useId();
  return <Labelled id={id} label={label} hint={hint} className={wrapperClass}><textarea id={id} rows={3} {...props} className={`${inputClass} ${className}`} /></Labelled>;
}

export function Select({ label, hint, wrapperClass, className = "", ...props }: ComponentProps<"select"> & FieldProps) {
  const id = useId();
  return <Labelled id={id} label={label} hint={hint} className={wrapperClass}><select id={id} {...props} className={`${inputClass} ${className}`} /></Labelled>;
}

export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <Labelled id={id} label={label}>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`Pick ${label.toLowerCase()}`} value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} className="w-10 h-10 rounded border border-gray-300 cursor-pointer flex-shrink-0" />
        <input id={id} value={value} maxLength={7} onChange={(e) => onChange(e.target.value)} placeholder="#7B2332" className={`${inputClass} font-mono`} />
      </div>
    </Labelled>
  );
}

export function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer text-sm">
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="sr-only peer" />
      <span aria-hidden="true" className="relative w-10 h-6 flex-shrink-0 rounded-full bg-gray-300 transition-colors peer-checked:bg-varkaya-primary peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-varkaya-primary peer-disabled:opacity-50 after:absolute after:top-1 after:left-1 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
      <span>{label}{hint && <span className="block text-xs text-gray-500">{hint}</span>}</span>
    </label>
  );
}

export function Tabs<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5 mb-5">
      {options.map((o) => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={`px-3 py-2 text-xs rounded ${o.value === value ? "bg-varkaya-primary text-white" : "bg-white border border-gray-300 text-gray-700 hover:border-gray-400"}`}>{o.label}</button>)}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="text-center py-12 px-4 text-sm text-gray-500">{children}</div>;
}

/** Shows progress, the reason of a failure with a way to retry, or the data. */
export function Load<T>({ state, children }: { state: Loaded<T>; children: (data: T) => ReactNode }) {
  if (state.data !== null) return <>{state.error && <ErrorBox message={state.error} retry={state.reload} />}{children(state.data)}</>;
  if (state.error) return <ErrorBox message={state.error} retry={state.reload} />;
  return <Empty><Loader2 size={20} className="animate-spin mx-auto mb-2" />Loading…</Empty>;
}

export function ErrorBox({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="mb-5 p-4 bg-red-50 border border-red-200 rounded text-sm text-red-800 flex flex-wrap items-center justify-between gap-3">
      {message}{retry && <button type="button" onClick={retry} className="underline font-medium">Try again</button>}
    </div>
  );
}

export function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex justify-center items-center gap-3 mt-5 text-sm">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
      <span className="text-gray-600">Page {page} of {pages}</span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Button>
    </nav>
  );
}

export function MoveButtons({ index, count, onMove, name }: { index: number; count: number; onMove: (to: number) => void; name: string }) {
  return (
    <div className="flex flex-col">
      <IconButton label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(index - 1)} className="!p-1"><ChevronUp size={16} /></IconButton>
      <IconButton label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)} className="!p-1"><ChevronDown size={16} /></IconButton>
    </div>
  );
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}

export function Thumb({ url, className = "w-12 h-12" }: { url: string | null | undefined; className?: string }) {
  return <div className={`${className} bg-gray-100 rounded overflow-hidden flex-shrink-0`}>{url && <img src={imageUrl(url)} alt="" loading="lazy" className="w-full h-full object-cover" />}</div>;
}

/** Choose a picture from the computer, or paste its address. */
export function ImageInput({ label, value, onChange, folder, hint }: { label: string; value: string; onChange: (url: string) => void; folder: string; hint?: string }) {
  const id = useId();
  const { busy, run } = useAction();
  return (
    <Labelled id={id} label={label} hint={hint}>
      <div className="flex items-start gap-3">
        <Thumb url={value} className="w-20 h-20" />
        <div className="flex-1 min-w-0 space-y-2">
          <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Upload a picture or paste its address" className={inputClass} />
          <div className="flex gap-2">
            <label className={`${buttonClass("secondary")} !py-1.5 cursor-pointer focus-within:ring-2 focus-within:ring-varkaya-primary ${busy ? "opacity-50 pointer-events-none" : ""}`}>
              <Upload size={14} />{busy ? "Uploading…" : "Upload"}
              <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void run(async () => onChange((await uploadFile(file, folder)).url));
              }} />
            </label>
            {value && <Button variant="secondary" className="!py-1.5" onClick={() => onChange("")}>Remove</Button>}
          </div>
        </div>
      </div>
    </Labelled>
  );
}

/** Uses the browser's own dialog, which handles focus, the Escape key and screen readers. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }} className={`w-[calc(100%-2rem)] ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[90vh] rounded-lg p-0 backdrop:bg-black/50`}>
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 mb-5"><h2 className="text-lg font-medium text-varkaya-dark">{title}</h2><IconButton label="Close" onClick={() => dialog.current?.close()}><X size={18} /></IconButton></div>
        {children}
      </div>
    </dialog>
  );
}

export function Table({ head, children, empty }: { head: { label: string; right?: boolean }[]; children: ReactNode; empty?: ReactNode }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-gray-200 bg-gray-50">{head.map((h, i) => <th key={i} scope="col" className={`p-3 text-xs font-medium text-gray-600 whitespace-nowrap ${h.right ? "text-right" : "text-left"}`}>{h.label || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
        <tbody className="divide-y divide-gray-100">{children}</tbody>
      </table>
      {empty && <Empty>{empty}</Empty>}
    </div>
  );
}

const BADGES = {
  green: "bg-green-100 text-green-800", yellow: "bg-yellow-100 text-yellow-900", red: "bg-red-100 text-red-800",
  blue: "bg-blue-100 text-blue-800", purple: "bg-purple-100 text-purple-800", gray: "bg-gray-100 text-gray-700",
};
export type BadgeColor = keyof typeof BADGES;

export function Badge({ color = "gray", children }: { color?: BadgeColor; children: ReactNode }) {
  return <span className={`inline-block px-2 py-0.5 text-xs rounded-full whitespace-nowrap ${BADGES[color]}`}>{children}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-5">
      <div className="text-xs text-gray-600">{label}</div>
      <div className="text-xl sm:text-2xl font-semibold text-varkaya-dark mt-1 break-words">{value}</div>
      {hint && <div className="text-xs text-gray-500 mt-1">{hint}</div>}
    </div>
  );
}
