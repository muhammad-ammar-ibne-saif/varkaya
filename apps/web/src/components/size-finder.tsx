"use client";

import { useEffect, useState } from "react";
import { adviseSize, BODY, Measurements, readMeasurements, saveMeasurements } from "@/lib/size-advice";

type Part = (typeof BODY)[number];

/** Suggests a standard size from body measurements in inches. */
export function SizeFinder({ chart, offered = [], parts = ["Bust", "Waist", "Hips"], fit, onChoose }: { chart: string[][]; offered?: string[]; parts?: Part[]; fit?: string; onChoose?: (size: string) => void }) {
  const [body, setBody] = useState<Measurements>({});
  useEffect(() => setBody(readMeasurements()), []);

  const entered = parts.filter((p) => Number(body[p]) > 0);
  const advice = entered.length === parts.length ? adviseSize(chart, Object.fromEntries(parts.map((p) => [p, body[p]])), offered) : null;

  function change(part: Part, value: string) {
    const next = { ...body, [part]: value };
    setBody(next);
    saveMeasurements(next);
  }

  return (
    <div className="p-5 bg-varkaya-gold/10">
      <p className="text-sm text-varkaya-text mb-4">Measure your body in inches, keeping the tape level but not tight.</p>
      <div className={`grid gap-3 ${parts.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
        {parts.map((p) => (
          <label key={p} className="text-xs text-varkaya-text">{p}
            <input type="number" inputMode="decimal" min={10} max={80} step={0.5} value={body[p] ?? ""} onChange={(e) => change(p, e.target.value)} className="field mt-1 px-3 py-2.5 text-base sm:text-sm text-varkaya-dark" />
          </label>
        ))}
      </div>
      <div aria-live="polite">
        {advice && (
          <div className="mt-4 text-sm text-varkaya-dark">
            <p>We suggest size <strong>{advice.size}</strong>.{advice.between && ` You are between two sizes. ${/relax|wide|loose|oversize/i.test(fit ?? "") ? "This style is cut wide, so one size smaller can also work." : "The larger one is more comfortable, and a tailor can take it in."}`}</p>
            {onChoose && <button type="button" onClick={() => onChoose(advice.size)} className="underline underline-offset-4 mt-2">Choose size {advice.size}</button>}
          </div>
        )}
        {entered.length === parts.length && !advice && <p className="mt-4 text-sm text-varkaya-dark">These measurements are outside our standard sizes. Our custom tailoring may be a better choice.</p>}
      </div>
    </div>
  );
}
