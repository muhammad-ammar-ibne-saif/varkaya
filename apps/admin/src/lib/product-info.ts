/** Facts about a product. The API accepts these names, and the shop filters by fabric, fit and sleeve. */
export type Fact = "Fabric" | "Fit" | "Sleeve" | "Season" | "Occasion" | "Care" | "Model" | "Dispatch";
export type Facts = Partial<Record<Fact, string>>;

export const readFacts = (details: { name: string; value: string }[] | undefined) => Object.fromEntries((details ?? []).map((d) => [d.name, d.value])) as Facts;

/** A table is typed as one line per row, with commas between the values. */
export const tableText = (rows: string[][] | null | undefined) => (rows ?? []).map((r) => r.join(", ")).join("\n");
export const tableRows = (text: string) => text.split("\n").map((r) => r.trim()).filter(Boolean).map((r) => r.split(",").map((c) => c.trim()));
