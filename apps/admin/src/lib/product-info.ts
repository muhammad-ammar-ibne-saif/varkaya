/**
 * Facts about a product, such as its fabric. They are saved below the description, after a line with "---".
 * apps/web/src/lib/product-info.ts reads the same format.
 */
export const FACTS = ["Fabric", "Fit", "Sleeve", "Season", "Occasion", "Care", "Model", "Dispatch", "Garment", "Goes with", "Made to measure"] as const;
export type Fact = (typeof FACTS)[number];
export type Facts = Partial<Record<Fact, string>>;

export function readInfo(description: string | null | undefined): { text: string; facts: Facts } {
  const [text, ...rest] = (description ?? "").replace(/\r/g, "").split(/\n\s*-{3,}\s*(?:\n|$)|^-{3,}\s*\n/);
  const facts: Facts = {};
  for (const line of rest.join("\n").split("\n")) {
    const at = line.indexOf(":");
    const name = FACTS.find((f) => f.toLowerCase() === line.slice(0, at).trim().toLowerCase());
    if (at > 0 && name && line.slice(at + 1).trim()) facts[name] = line.slice(at + 1).trim();
  }
  return { text: text.trim(), facts };
}

export function writeInfo(text: string, facts: Facts): string {
  const lines = FACTS.flatMap((f) => { const value = (facts[f] ?? "").replace(/\s*\n\s*/g, f === "Garment" ? " / " : " ").trim(); return value ? [`${f}: ${value}`] : []; });
  return [text.trim(), ...(lines.length ? ["---", ...lines] : [])].join("\n").trim();
}
