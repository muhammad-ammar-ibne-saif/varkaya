/** Facts about a product, as they are entered in the admin panel. */
export type Fact = "Fabric" | "Fit" | "Sleeve" | "Season" | "Occasion" | "Care" | "Model" | "Dispatch";

export interface ProductFacts {
  details?: { name: string; value: string }[];
  /** Pieces that go with this one, the best first. */
  matches?: { match: { id: string; slug: string } }[];
}

export const fact = (p: ProductFacts, name: Fact) => p.details?.find((d) => d.name === name)?.value ?? "";
export const matchSlugs = (p: ProductFacts) => (p.matches ?? []).map((m) => m.match.slug);
/** "Cotton, Elastane" as separate values. */
export const list = (value: string | undefined) => (value ?? "").split(",").map((v) => v.trim()).filter(Boolean);
