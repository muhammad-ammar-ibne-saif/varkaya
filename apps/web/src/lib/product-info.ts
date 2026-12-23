/**
 * Facts about a product, such as its fabric. The admin panel saves them below the description, after a line
 * with "---", one per line as "Fabric: Cotton". That way the search finds them too.
 * apps/admin/src/lib/product-info.ts writes the same format.
 */
export const FACTS = ["Fabric", "Fit", "Sleeve", "Season", "Occasion", "Care", "Model", "Dispatch", "Garment", "Goes with", "Made to measure"] as const;
export type Fact = (typeof FACTS)[number];

export interface ProductInfo {
  text: string;
  facts: Partial<Record<Fact, string>>;
}

export function productInfo(description: string | null | undefined): ProductInfo {
  const [text, ...rest] = (description ?? "").replace(/\r/g, "").split(/\n\s*-{3,}\s*(?:\n|$)|^-{3,}\s*\n/);
  const facts: ProductInfo["facts"] = {};
  for (const line of rest.join("\n").split("\n")) {
    const at = line.indexOf(":");
    const name = FACTS.find((f) => f.toLowerCase() === line.slice(0, at).trim().toLowerCase());
    const value = line.slice(at + 1).trim();
    if (at > 0 && name && value) facts[name] = value;
  }
  return { text: text.trim(), facts };
}

export const list = (value: string | undefined) => (value ?? "").split(",").map((v) => v.trim()).filter(Boolean);
export const isMadeToMeasure = (info: ProductInfo) => /^(yes|true)$/i.test(info.facts["Made to measure"] ?? "");

/** "Size, Waist, Hips / S, 28, 38" as rows. */
export function garmentTable(info: ProductInfo): string[][] {
  const rows = (info.facts.Garment ?? "").split("/").map((row) => row.split(",").map((c) => c.trim())).filter((r) => r.some(Boolean));
  return rows.length > 1 && rows.every((r) => r.length === rows[0].length) ? rows : [];
}
