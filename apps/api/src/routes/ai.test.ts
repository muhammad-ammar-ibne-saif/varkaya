import { describe, expect, it } from "vitest";
import { parseSearch, requestedPieces, tryOnPrompt } from "./ai";

describe("parseSearch", () => {
  it("separates colour, price limit and words", () => {
    expect(parseSearch("Maroon kurta under Rs. 9,000")).toMatchObject({ colors: ["maroon"], maxPrice: 9000, minPrice: undefined, text: "kurta" });
  });

  it("matches whole words only", () => {
    // "tailored" ends in "red" and "simple" is a keyword of its own
    expect(parseSearch("tailored blazer").colors).toEqual([]);
  });

  it("keeps a price range", () => {
    expect(parseSearch("silk above 2000 below 5000")).toMatchObject({ minPrice: 2000, maxPrice: 5000, text: "silk" });
  });

  it("handles symbols without failing", () => {
    expect(parseSearch("%$#@").text).toBe("");
  });
});

describe("the fitting room", () => {
  it("accepts one piece or several, each only once", () => {
    expect(requestedPieces({ productId: "a" })).toEqual(["a"]);
    expect(requestedPieces({ productIds: "a, b,,a", productId: "b" })).toEqual(["a", "b"]);
    expect(requestedPieces({ productIds: ["a"] })).toEqual([]);
    expect(requestedPieces(undefined)).toEqual([]);
  });

  it("names every piece with the picture that shows it", () => {
    const prompt = tryOnPrompt(["The Line Shirt", 'A "quoted"\nname']);
    expect(prompt).toContain('picture 2 shows "The Line Shirt"');
    expect(prompt).toContain('picture 3 shows "A  quoted  name"');
  });
});
