/** Estimates a size from height, weight and shape, for people without a tape measure. */
export const SHAPES = ["Even", "Fuller bust", "Fuller waist", "Fuller hips"] as const;
export const FITS = ["Close", "Relaxed", "Oversized"] as const;
export interface Body { height: number; weight: number; shape: number; fit: number }

/** Body measurements in inches. Averages for grown women, so a real measurement is always better. */
export function estimateBody({ height, weight, shape }: Body) {
  const taller = height - 160;
  return {
    bust: (0.6 * weight + 53 - 0.1 * taller) / 2.54 + (shape === 1 ? 1.5 : 0),
    waist: (0.75 * weight + 31 - 0.15 * taller) / 2.54 + (shape === 2 ? 2 : 0),
    hips: (0.6 * weight + 62 - 0.05 * taller) / 2.54 + (shape === 3 ? 1.5 : 0),
  };
}

/** The sizes of the chart for a top and for a bottom. Null when the body is outside of the chart. */
export function estimateSizes(body: Body, chart: string[][]): { top: string | null; bottom: string | null; bust: number } | null {
  const [head, ...rows] = chart;
  const column = (name: string) => head?.findIndex((h) => h.trim().toLowerCase() === name) ?? -1;
  const [bust, waist, hips] = ["bust", "waist", "hips"].map(column);
  if (Math.min(bust, waist, hips) < 1 || !rows.length) return null;
  const is = estimateBody(body);
  // Half an inch more than the chart says still fits.
  const first = (at: number, value: number) => { const i = rows.findIndex((r) => Number(r[at]) >= value - 0.5); return i < 0 ? rows.length : i; };
  // One size up is relaxed, and two sizes up is oversized.
  return { top: rows[first(bust, is.bust) + body.fit]?.[0]?.trim() ?? null, bottom: rows[Math.max(first(waist, is.waist), first(hips, is.hips))]?.[0]?.trim() ?? null, bust: Math.round(is.bust) };
}
