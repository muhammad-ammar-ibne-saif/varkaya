"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import Link from "next/link";

type Category = "women" | "men" | "children";
type Unit = "inches" | "cm";

const sizeData: Record<Category, { headers: string[]; sizes: string[][]; tips: string[] }> = {
  women: {
    headers: ["Size", "Bust", "Waist", "Hips", "Shoulder", "Sleeve", "Length"],
    sizes: [
      ["XS", "32", "26", "35", "14", "22", "38"],
      ["S", "34", "28", "37", "14.5", "22.5", "39"],
      ["M", "36", "30", "39", "15", "23", "40"],
      ["L", "38", "32", "41", "15.5", "23.5", "41"],
      ["XL", "40", "34", "43", "16", "24", "42"],
      ["XXL", "42", "36", "45", "16.5", "24.5", "43"],
    ],
    tips: [
      "Bust: Measure around the fullest part of your chest, keeping the tape level.",
      "Waist: Measure around your natural waistline, the narrowest part of your torso.",
      "Hips: Measure around the widest part of your hips/buttocks.",
      "Shoulder: Measure from one shoulder point to the other across the back.",
      "For a relaxed fit, go one size up. For tailored/fitted styles, use exact measurements.",
    ],
  },
  men: {
    headers: ["Size", "Chest", "Waist", "Hips", "Shoulder", "Sleeve", "Length"],
    sizes: [
      ["S", "36", "30", "37", "16.5", "24", "28"],
      ["M", "38", "32", "39", "17", "24.5", "29"],
      ["L", "40", "34", "41", "17.5", "25", "30"],
      ["XL", "42", "36", "43", "18", "25.5", "31"],
      ["XXL", "44", "38", "45", "18.5", "26", "32"],
      ["3XL", "46", "40", "47", "19", "26.5", "33"],
    ],
    tips: [
      "Chest: Measure around the widest part of your chest, under your arms.",
      "Waist: Measure around your natural waist, at the belly button level.",
      "For shalwar kameez, the length is measured from shoulder to desired hemline.",
      "Sherwani should be measured over the kurta you plan to wear underneath.",
    ],
  },
  children: {
    headers: ["Age", "Chest", "Waist", "Height", "Length"],
    sizes: [
      ["2-3 yrs", "22", "20", "36", "18"],
      ["4-5 yrs", "24", "22", "42", "21"],
      ["6-7 yrs", "26", "23", "48", "24"],
      ["8-9 yrs", "28", "24", "52", "27"],
      ["10-11 yrs", "30", "25", "56", "30"],
      ["12-13 yrs", "32", "26", "60", "33"],
    ],
    tips: [
      "Measure your child while they are standing straight.",
      "For growing children, we recommend ordering one size up.",
      "Height is measured from head to toe without shoes.",
    ],
  },
};

function convertToCm(value: string): string {
  const num = parseFloat(value);
  if (isNaN(num)) return value;
  return (num * 2.54).toFixed(1);
}

export default function SizeGuidePage() {
  const [category, setCategory] = useState<Category>("women");
  const [unit, setUnit] = useState<Unit>("inches");

  const data = sizeData[category];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <nav className="flex items-center gap-2 text-xs text-varkaya-text-light mb-6">
        <Link href="/" className="hover:text-varkaya-primary">Home</Link>
        <span>/</span>
        <span className="text-varkaya-text">Size Guide</span>
      </nav>

      <h1 className="font-heading text-3xl sm:text-4xl font-light text-varkaya-dark mb-3">Size Guide</h1>
      <p className="text-sm text-varkaya-text-light mb-8 max-w-xl">
        Find your perfect fit with our detailed size chart. All measurements are in {unit}.
        If you&apos;re between sizes, we recommend ordering the larger size for comfort.
      </p>

      {/* Category tabs */}
      <div className="flex gap-0 border-b border-gray-200 mb-6">
        {(["women", "men", "children"] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 sm:px-6 py-3 text-xs tracking-wider uppercase font-medium transition-colors relative ${
              category === cat
                ? "text-varkaya-primary"
                : "text-varkaya-text-light hover:text-varkaya-text"
            }`}
          >
            {cat}
            {category === cat && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-varkaya-primary" />
            )}
          </button>
        ))}
        <div className="ml-auto flex items-center">
          <button
            onClick={() => setUnit(unit === "inches" ? "cm" : "inches")}
            className="text-xs text-varkaya-primary hover:underline px-3 py-2"
          >
            Switch to {unit === "inches" ? "cm" : "inches"}
          </button>
        </div>
      </div>

      {/* Size table */}
      <div className="overflow-x-auto -mx-4 sm:mx-0">
        <table className="w-full text-sm min-w-[480px]">
          <thead>
            <tr className="border-b border-gray-200">
              {data.headers.map((h) => (
                <th key={h} className="text-left py-3 px-3 text-xs font-semibold tracking-wider uppercase text-varkaya-text-light">
                  {h} {h !== "Size" && h !== "Age" ? `(${unit === "inches" ? "in" : "cm"})` : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.sizes.map((row, i) => (
              <tr key={i} className="border-b border-gray-50 hover:bg-varkaya-primary/3 transition-colors">
                {row.map((cell, j) => (
                  <td key={j} className={`py-3 px-3 ${j === 0 ? "font-semibold text-varkaya-dark" : "text-varkaya-text"}`}>
                    {j === 0 ? cell : unit === "cm" ? convertToCm(cell) : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* How to measure */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h2 className="font-heading text-xl font-light text-varkaya-dark mb-4">How to Measure</h2>
          <ul className="space-y-3">
            {data.tips.map((tip, i) => (
              <li key={i} className="flex gap-3 text-sm text-varkaya-text leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-varkaya-primary/10 text-varkaya-primary text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                {tip}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-varkaya-primary/5 p-6 rounded-lg">
          <h3 className="text-sm font-semibold text-varkaya-dark mb-3">Need a Custom Size?</h3>
          <p className="text-sm text-varkaya-text-light mb-4">
            We offer custom sizing on all our formal wear. Select &quot;Custom Size&quot; on the product page
            and enter your exact measurements for a perfect fit.
          </p>
          <Link
            href="/products"
            className="inline-block px-5 py-2.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90"
          >
            Shop Now
          </Link>
        </div>
      </div>

      {/* General tips */}
      <div className="mt-10 border-t border-gray-100 pt-8">
        <h3 className="text-sm font-semibold text-varkaya-dark mb-3">General Tips</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="text-sm text-varkaya-text-light">
            <span className="font-medium text-varkaya-text block mb-1">Use a Soft Tape</span>
            Use a flexible measuring tape, not a ruler. Measure directly on your body or over thin clothing.
          </div>
          <div className="text-sm text-varkaya-text-light">
            <span className="font-medium text-varkaya-text block mb-1">Stand Naturally</span>
            Stand straight with arms relaxed at your sides. Don&apos;t suck in your stomach.
          </div>
          <div className="text-sm text-varkaya-text-light">
            <span className="font-medium text-varkaya-text block mb-1">Get Help</span>
            For best results, have someone else take your measurements, especially for back and shoulder width.
          </div>
        </div>
      </div>
    </div>
  );
}
