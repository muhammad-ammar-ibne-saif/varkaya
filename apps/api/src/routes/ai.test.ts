import { describe, it, expect } from "vitest";

describe("AI Search intent parsing", () => {
  const colorKeywords = ["red", "blue", "green", "black", "white", "pink", "yellow", "maroon", "gold", "beige", "brown", "navy", "cream"];

  function parseColors(query: string): string[] {
    return colorKeywords.filter((c) => query.toLowerCase().includes(c));
  }

  function parsePrice(query: string): { max?: number; min?: number } {
    const maxMatch = query.match(/under\s+(?:rs\.?\s*)?(\d+)/i) || query.match(/below\s+(?:rs\.?\s*)?(\d+)/i);
    const minMatch = query.match(/above\s+(?:rs\.?\s*)?(\d+)/i) || query.match(/over\s+(?:rs\.?\s*)?(\d+)/i);
    return { max: maxMatch ? Number(maxMatch[1]) : undefined, min: minMatch ? Number(minMatch[1]) : undefined };
  }

  it("should detect colors in queries", () => {
    expect(parseColors("red formal dress")).toEqual(["red"]);
    expect(parseColors("black and gold kurta")).toEqual(["black", "gold"]);
    expect(parseColors("simple cotton shirt")).toEqual([]);
  });

  it("should parse price ranges", () => {
    expect(parsePrice("under 5000")).toEqual({ max: 5000, min: undefined });
    expect(parsePrice("above Rs. 3000")).toEqual({ max: undefined, min: 3000 });
    expect(parsePrice("below rs 2000")).toEqual({ max: 2000, min: undefined });
    expect(parsePrice("silk kurta")).toEqual({ max: undefined, min: undefined });
  });

  it("should handle natural language queries", () => {
    const query = "red formal dress under 5000";
    const colors = parseColors(query);
    const price = parsePrice(query);
    expect(colors).toContain("red");
    expect(price.max).toBe(5000);
  });

  it("should detect Pakistani fashion keywords", () => {
    const categoryKeywords: Record<string, string[]> = {
      traditional: ["shalwar", "kameez", "kurta", "lehenga", "gharara"],
      formal: ["formal", "wedding", "bridal", "party"],
      casual: ["casual", "everyday", "daily"],
    };

    function parseCategories(query: string): string[] {
      const lower = query.toLowerCase();
      const detected: string[] = [];
      for (const [cat, keywords] of Object.entries(categoryKeywords)) {
        if (keywords.some((k) => lower.includes(k))) detected.push(cat);
      }
      return detected;
    }

    expect(parseCategories("bridal lehenga")).toEqual(["traditional", "formal"]);
    expect(parseCategories("casual kurta")).toEqual(["traditional", "casual"]);
    expect(parseCategories("silk fabric")).toEqual([]);
  });
});

describe("Style Recommendations", () => {
  it("should filter out the source product", () => {
    const sourceId = "prod_1";
    const products = [
      { id: "prod_1", name: "A" },
      { id: "prod_2", name: "B" },
      { id: "prod_3", name: "C" },
    ];
    const recommendations = products.filter((p) => p.id !== sourceId);
    expect(recommendations).toHaveLength(2);
    expect(recommendations.map((r) => r.id)).not.toContain(sourceId);
  });
});
