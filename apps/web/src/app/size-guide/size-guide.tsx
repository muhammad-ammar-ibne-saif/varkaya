"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";

interface Chart { name: string; rows: string[][]; tips: string[] }

const toCm = (value: string) => (/^\s*\d+(\.\d+)?\s*$/.test(value) ? (Number(value) * 2.54).toFixed(1) : value);

export function SizeGuide({ charts }: { charts: Chart[] }) {
  const [index, setIndex] = useState(0);
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const chart = charts[index];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <PageHeader title="Size guide" subtitle="These are body measurements. If you are between two sizes, choose the larger one for comfort." />
      {chart && (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {charts.length > 1 && charts.map((c, i) => <button key={c.name} onClick={() => setIndex(i)} aria-pressed={i === index} className={`px-5 py-2.5 text-sm border ${i === index ? "bg-varkaya-dark text-white border-varkaya-dark" : "border-varkaya-primary/20 hover:border-varkaya-primary"}`}>{c.name}</button>)}
            <button onClick={() => setUnit(unit === "in" ? "cm" : "in")} className="ml-auto text-sm text-varkaya-primary hover:underline py-2">Show in {unit === "in" ? "centimetres" : "inches"}</button>
          </div>
          <div className="overflow-x-auto bg-white border border-gray-100">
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
      <div className="mt-10 p-6 bg-varkaya-primary/5">
        <h2 className="font-heading text-2xl mb-2">Need your own size?</h2>
        <p className="text-sm text-varkaya-text mb-5">Choose &ldquo;Order in my own measurements&rdquo; on any product page and we make the piece for you.</p>
        <Link href="/products" className="btn-primary">Shop all products</Link>
      </div>
    </div>
  );
}
