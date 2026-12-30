"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { SizeFinder } from "@/components/size-finder";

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
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <PageHeader title="Size and fit guide" subtitle="Find your size, learn how to measure, and see how body and garment measurements differ." />
      {chart && (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {charts.length > 1 && charts.map((c, i) => <button key={c.name} onClick={() => setIndex(i)} aria-pressed={i === index} className={`px-5 py-2.5 text-sm border ${i === index ? "bg-varkaya-dark text-white border-varkaya-dark" : "border-varkaya-dark/20 hover:border-varkaya-dark"}`}>{c.name}</button>)}
            <button onClick={() => setUnit(unit === "in" ? "cm" : "in")} className="ml-auto text-sm text-varkaya-primary hover:underline py-2">Show in {unit === "in" ? "centimetres" : "inches"}</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">{chart.name} sizes in {unit === "in" ? "inches" : "centimetres"}</caption>
              <thead><tr>{chart.rows[0].map((h, i) => <th key={i} scope="col" className="text-left p-3 font-semibold whitespace-nowrap">{h}{i > 0 && ` (${unit})`}</th>)}</tr></thead>
              <tbody>
                {chart.rows.slice(1).map((row, i) => (
                  <tr key={i} className="border-t border-gray-100">
                    {row.map((cell, j) => (j === 0 ? <th key={j} scope="row" className="text-left p-3 font-semibold">{cell}</th> : <td key={j} className="p-3 text-varkaya-text">{unit === "cm" ? toCm(cell) : cell}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {chart.tips.length > 0 && (
            <>
              <h2 className="font-heading text-2xl mt-10 mb-4">How to measure</h2>
              <ul className="list-disc pl-5 space-y-2 text-sm text-varkaya-text leading-relaxed">{chart.tips.map((tip, i) => <li key={i}>{tip}</li>)}</ul>
            </>
          )}
        </>
      )}
      {chart && !/^men/i.test(chart.name) && (
        <section className="mt-14">
          <h2 className="font-heading text-3xl font-normal mb-4">Find your size</h2>
          <SizeFinder chart={chart.rows} />
        </section>
      )}
      <section className="mt-14">
        <h2 className="font-heading text-3xl font-normal mb-3">Body and garment measurements</h2>
        <p className="text-varkaya-text leading-relaxed mb-5">The chart above shows your <strong className="font-medium">body</strong>. A finished piece is larger, because you need room to move, and how much depends on the fit. Product pages list the <strong className="font-medium">garment</strong> measurements where we have them. Compare those with a piece you already own.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-varkaya-dark/20 text-left"><th scope="col" className="py-3 pr-4 font-medium">Measurement</th><th scope="col" className="py-3 pr-4 font-medium">On your body</th><th scope="col" className="py-3 font-medium">On the garment</th></tr></thead>
            <tbody>{GARMENT.map((row) => <tr key={row[0]} className="border-b border-varkaya-dark/10"><th scope="row" className="text-left font-medium py-3 pr-4">{row[0]}</th><td className="py-3 pr-4 text-varkaya-text">{row[1]}</td><td className="py-3 text-varkaya-text">{row[2]}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <div className="mt-14 p-6 sm:p-8 bg-[#E1E3E0]">
        <h2 className="font-heading text-3xl font-normal mb-2">Need your own size?</h2>
        <p className="text-varkaya-text mb-6">Coats and selected pieces can be made to your measurements.</p>
        <Link href="/custom-tailoring" className="btn-primary">Custom tailoring</Link>
      </div>
    </div>
  );
}
