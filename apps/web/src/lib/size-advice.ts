export type Measurements = Partial<Record<(typeof BODY)[number], string>>;
export const BODY = ["Bust", "Waist", "Hips", "Shoulder", "Sleeve", "Length"] as const;
const KEY = "varkaya-measurements";

/** Kept in this browser only. Nothing is sent to the shop until the customer sends it. */
export function readMeasurements(): Measurements {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return Object.fromEntries(BODY.flatMap((b) => (typeof saved?.[b] === "string" && saved[b] ? [[b, saved[b]]] : [])));
  } catch {
    return {};
  }
}
export const saveMeasurements = (m: Measurements) => localStorage.setItem(KEY, JSON.stringify(m));

export interface Advice { size: string; between: boolean }

/** The smallest size of the chart that covers every given measurement, in inches. */
export function adviseSize(chart: string[][], body: Measurements, offered: string[]): Advice | null {
  const [head, ...rows] = chart;
  if (!head) return null;
  const columns = BODY.flatMap((name) => {
    const at = head.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
    const value = Number(body[name]);
    return at > 0 && value > 0 ? [{ at, value }] : [];
  });
  const usable = rows.filter((r) => !offered.length || offered.some((s) => s.toUpperCase() === r[0].trim().toUpperCase()));
  if (!columns.length || !usable.length) return null;
  const fits = columns.map(({ at, value }) => usable.findIndex((r) => value <= Number(r[at]) + 0.5));
  if (fits.includes(-1)) return null;
  const best = Math.max(...fits);
  return { size: usable[best][0].trim(), between: Math.min(...fits) !== best };
}
