import type { Metadata } from "next";
import { getSite } from "@/lib/site";
import { SizeGuide } from "./size-guide";

export const metadata: Metadata = {
  title: "Size guide",
  description: "Size charts in inches and centimetres, how to measure yourself, and how body and garment measurements differ.",
};

export default async function SizeGuidePage() {
  const charts = (await getSite()).sizeCharts.filter((c) => c?.name && Array.isArray(c.rows) && c.rows.length > 1 && c.rows.every(Array.isArray));
  return <SizeGuide charts={charts.map((c) => ({ ...c, tips: Array.isArray(c.tips) ? c.tips : [] }))} />;
}
