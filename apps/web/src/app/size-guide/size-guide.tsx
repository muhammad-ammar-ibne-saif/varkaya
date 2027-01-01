"use client";

import Link from "next/link";
import { useState } from "react";
import { SizeFinder } from "@/components/size-finder";
import { SizeTool } from "@/components/size-tool";
import { Band } from "@/components/stage";
import { BLOCKS } from "@/lib/standard-clothes";

interface Chart { name: string; rows: string[][]; tips: string[] }

const GARMENT = [
  ["Waist", "Around your natural waist", "Around the inside of the waistband"],
  ["Hips", "Around the widest part", "Across the piece at the same height, times two"],
  ["Inseam", "Inside of the leg to the floor", "Inside seam from crotch to hem"],
  ["Outseam", "Not needed", "Waistband to hem along the side"],
  ["Thigh", "Around the fullest part", "Across the leg below the crotch, times two"],
];

const toCm = (value: string) => (/^\s*\d+(\.\d+)?\s*$/.test(value) ? (Number(value) * 2.54).toFixed(1) : value);

export function SizeGuide({ charts }: { charts: Chart[] }) {
  const [index, setIndex] = useState(0);
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const chart = charts[index];

  return (
    <>
      <Band title="Your size" from={BLOCKS.sky} max={300} />
      {chart && !/^men/i.test(chart.name) && (
        <section className="bg-block-sky text-varkaya-dark"><div className="max-w-[900px] lg:max-w-[1100px] mx-auto px-5 sm:px-8 pt-2 pb-12 lg:pb-24"><SizeTool chart={chart.rows} /></div></section>
      )}
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-11 lg:py-24">
      <h2 className="display mb-7">Size chart</h2>
      {chart && (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {charts.length > 1 && charts.map((c, i) => <button key={c.name} onClick={() => setIndex(i)} aria-pressed={i === index} className={`px-6 min-h-12 text-lg border ${i === index ? "bg-varkaya-dark text-white border-varkaya-dark" : "border-varkaya-dark/20 hover:border-varkaya-dark"}`}>{c.name}</button>)}
            <button onClick={() => setUnit(unit === "in" ? "cm" : "in")} className="ml-auto min-h-11 underline underline-offset-4">Show in {unit === "in" ? "centimetres" : "inches"}</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-lg tabular-nums">
              <caption className="sr-only">{chart.name} sizes in {unit === "in" ? "inches" : "centimetres"}</caption>
              <thead><tr>{chart.rows[0].map((h, i) => <th key={i} scope="col" className="text-left py-4 pr-5 font-medium whitespace-nowrap">{h}{i > 0 && ` (${unit})`}</th>)}</tr></thead>
              <tbody>
                {chart.rows.slice(1).map((row, i) => (
                  <tr key={i} className="border-t border-varkaya-dark/20">
                    {row.map((cell, j) => (j === 0 ? <th key={j} scope="row" className="text-left py-4 pr-5 font-medium">{cell}</th> : <td key={j} className="py-4 pr-5 text-varkaya-text">{unit === "cm" ? toCm(cell) : cell}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {chart.tips.length > 0 && (
            <>
              <h2 className="display mt-16 mb-5">How to measure</h2>
              <ul className="list-disc pl-5 space-y-2.5 text-lg leading-relaxed">{chart.tips.map((tip, i) => <li key={i}>{tip}</li>)}</ul>
            </>
          )}
        </>
      )}
      {chart && !/^men/i.test(chart.name) && (
        <section className="mt-16 lg:mt-24">
          <h2 className="display mb-6">Check it with a tape</h2>
          <SizeFinder chart={chart.rows} />
        </section>
      )}
      <section className="mt-16 lg:mt-24">
        <h2 className="display mb-5">Body and garment measurements</h2>
        <p className="text-lg leading-relaxed mb-6">The chart above shows your <strong className="font-medium">body</strong>. A finished piece is larger, because you need room to move, and how much depends on the fit. Product pages list the <strong className="font-medium">garment</strong> measurements where we have them. Compare those with a piece you already own.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-lg tabular-nums">
            <thead><tr className="border-b border-varkaya-dark/20 text-left"><th scope="col" className="py-3 pr-4 font-medium">Measurement</th><th scope="col" className="py-3 pr-4 font-medium">On your body</th><th scope="col" className="py-3 font-medium">On the garment</th></tr></thead>
            <tbody>{GARMENT.map((row) => <tr key={row[0]} className="border-b border-varkaya-dark/10"><th scope="row" className="text-left font-medium py-3 pr-4">{row[0]}</th><td className="py-3 pr-4 text-varkaya-text">{row[1]}</td><td className="py-3 text-varkaya-text">{row[2]}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <div className="mt-16 lg:mt-24 p-7 lg:p-12 bg-block-clay">
        <h2 className="display mb-3">Need your own size?</h2>
        <p className="text-lg mb-6">Coats and selected pieces can be made to your measurements.</p>
        <Link href="/custom-tailoring" className="btn-primary">Made to measure</Link>
      </div>
      </div>
    </>
  );
}
