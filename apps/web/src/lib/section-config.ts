export interface Section {
  id: string;
  type: string;
  order: number;
  config: unknown;
}

/** An entry with a picture and a link, such as a category tile. */
export interface CardItem { title: string; text: string; image: string; link: string; products: string }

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
    /** A section with more than one list of cards gives the others a key of their own. */
    cards(fallback: (Partial<CardItem> & { title: string })[], key = "cards"): CardItem[] {
      const read = (source: unknown[]) => source.map((raw) => {
        const c = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        const text = (key: string) => (typeof c[key] === "string" ? (c[key] as string).trim() : "");
        return { title: text("title"), text: text("text"), image: text("image"), link: text("link"), products: text("products") };
      }).filter((c) => c.title || c.image);
      const saved = Array.isArray(data[key]) ? read(data[key]) : [];
      return saved.length ? saved : read(fallback);
    },
  };
}

export type SectionConfig = ReturnType<typeof sectionConfig>;
