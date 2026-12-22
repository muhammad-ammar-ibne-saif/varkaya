export interface Section {
  id: string;
  type: string;
  order: number;
  config: unknown;
}

/** Reads the settings of a homepage section. They are stored as JSON text and any field can be missing. */
export function sectionConfig(raw: unknown) {
  let data: Record<string, unknown> = {};
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw || "{}") : raw;
    if (parsed && typeof parsed === "object") data = parsed as Record<string, unknown>;
  } catch {}

  return {
    /** The first filled-in key wins. Older sections use other names for some fields. */
    text(keys: string | string[], fallback = ""): string {
      for (const key of [keys].flat()) {
        const value = data[key];
        if (typeof value === "string" && value.trim()) return value.trim();
      }
      return fallback;
    },
    number(key: string, fallback: number, min: number, max: number): number {
      const value = Number(data[key]);
      return data[key] !== "" && data[key] != null && Number.isFinite(value) ? Math.min(Math.max(value, min), max) : fallback;
    },
    flag(key: string, fallback: boolean): boolean {
      return typeof data[key] === "boolean" ? data[key] : fallback;
    },
    items(fallback: { title: string; text: string }[]): { title: string; text: string }[] {
      if (!Array.isArray(data.items)) return fallback;
      const items = data.items
        .map((i) => (typeof i === "string" ? { title: i, text: "" } : { title: String(i?.title ?? ""), text: String(i?.text ?? "") }))
        .filter((i) => i.title);
      return items.length ? items : fallback;
    },
  };
}

export type SectionConfig = ReturnType<typeof sectionConfig>;
