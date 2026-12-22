"use client";

import { useState } from "react";
import { money } from "@/lib/format";

export interface Series { name: string; color: string }
/** Checked together for colour blindness and contrast on white. */
export const CHART_COLORS = ["#A83246", "#C08A3E"];

function niceMax(value: number): number {
  if (value <= 0) return 1000;
  const unit = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 8, 10].map((n) => n * unit).find((n) => n >= value)!;
}

const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: n >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);

/** Amounts in rupees over time. Each column can be reached by pointer and keyboard, and a table holds the same numbers. */
export function BarChart({ title, series, points }: { title: string; series: Series[]; points: { label: string; short: string; values: number[] }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...points.flatMap((p) => p.values)));
  const every = Math.ceil(points.length / 6);
  const shown = active === null ? null : points[active];

  return (
    <figure>
      {series.length > 1 && (
        <figcaption className="flex gap-4 mb-3 text-xs text-gray-700">
          {series.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: s.color }} />{s.name}</span>)}
        </figcaption>
      )}
      <div className="flex gap-2">
        <div aria-hidden="true" className="h-52 flex flex-col justify-between text-xs text-gray-500 text-right -my-2 leading-4">{[max, max / 2, 0].map((n) => <span key={n}>{compact(n)}</span>)}</div>
        <div className="flex-1 min-w-0">
          <div role="group" aria-label={title} className="relative h-48 flex border-b border-gray-300" onPointerLeave={() => setActive(null)}>
            <div aria-hidden="true" className="absolute inset-x-0 top-0 border-t border-gray-100" /><div aria-hidden="true" className="absolute inset-x-0 top-1/2 border-t border-gray-100" />
            {points.map((p, i) => (
              <button key={p.label} type="button" aria-label={`${p.label}: ${series.map((s, j) => `${s.name} ${money(p.values[j])}`).join(", ")}`} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={() => setActive(i)}
                className={`relative flex-1 min-w-0 h-full flex items-end justify-center gap-0.5 px-px cursor-default focus:outline-none ${active === i ? "bg-gray-100" : ""}`}>
                {series.map((s, j) => <span key={s.name} className="flex-1 max-w-6 rounded-t" style={{ height: `${(Math.max(p.values[j], 0) / max) * 100}%`, minHeight: p.values[j] > 0 ? 2 : 0, background: s.color }} />)}
              </button>
            ))}
            {shown && (
              <div aria-hidden="true" className="pointer-events-none absolute top-0 z-10 bg-white border border-gray-300 rounded shadow-md px-3 py-2 text-xs whitespace-nowrap" style={active! < points.length / 2 ? { left: `${((active! + 1) / points.length) * 100}%` } : { right: `${(1 - active! / points.length) * 100}%` }}>
                <div className="text-gray-600 mb-1">{shown.label}</div>
                {series.map((s, j) => <div key={s.name} className="flex items-center gap-2"><span className="w-3 h-0.5" style={{ background: s.color }} /><strong>{money(shown.values[j])}</strong><span className="text-gray-600">{s.name}</span></div>)}
              </div>
            )}
          </div>
          <div aria-hidden="true" className="flex text-xs text-gray-500 mt-1.5">{points.map((p, i) => <span key={p.label} className="flex-1 min-w-0 flex justify-center whitespace-nowrap">{i % every === 0 && p.short}</span>)}</div>
        </div>
      </div>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-gray-600">Show as a table</summary>
        <div className="max-h-64 overflow-auto mt-2">
          <table className="w-full"><thead><tr className="text-left text-gray-600"><th className="py-1 font-medium">Date</th>{series.map((s) => <th key={s.name} className="py-1 font-medium text-right">{s.name}</th>)}</tr></thead>
            <tbody>{points.map((p) => <tr key={p.label} className="border-t border-gray-100"><td className="py-1">{p.label}</td>{p.values.map((v, j) => <td key={j} className="py-1 text-right tabular-nums">{money(v)}</td>)}</tr>)}</tbody></table>
        </div>
      </details>
    </figure>
  );
}

/** Parts of a whole, or a ranking. One colour, because the length already says it. */
export function BarList({ rows }: { rows: { label: string; value: number; text: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3 text-sm">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between gap-3 mb-1"><span>{r.label}</span><span className="font-medium whitespace-nowrap">{r.text}</span></div>
          <div className="h-2 bg-gray-100 rounded-r"><div className="h-full rounded-r" style={{ width: `${(Math.max(r.value, 0) / max) * 100}%`, background: CHART_COLORS[0] }} /></div>
        </li>
      ))}
    </ul>
  );
}
