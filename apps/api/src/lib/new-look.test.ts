import { describe, expect, it } from "vitest";
import content from "@varkaya/database/content/varkaya.json";
import { BEFORE, hasStandardImages, isStandardHomepage, settingsToChange } from "./new-look";

const untouched = Object.entries(BEFORE.settings).map(([key, value]) => ({ key, value }));
const sections = BEFORE.homepage.map((type) => ({ type, visible: true, config: "{}" }));

describe("new look", () => {
  it("changes every setting that is as the shop was filled", () => {
    expect(settingsToChange(untouched).map(([key]) => key).sort()).toEqual(Object.keys(BEFORE.settings).sort());
  });

  it("does not depend on the order of saved keys", () => {
    const colors = Object.fromEntries(Object.entries(BEFORE.settings.colors as object).reverse());
    expect(settingsToChange([{ key: "colors", value: colors }]).map(([key]) => key)).toContain("colors");
  });

  it("keeps what an admin has changed", () => {
    const saved = untouched.map((s) => (s.key === "colors" ? { key: "colors", value: { ...(s.value as object), primary: "#123456" } } : s));
    expect(settingsToChange(saved).map(([key]) => key)).not.toContain("colors");
  });

  it("only replaces a homepage that nobody has edited", () => {
    expect(isStandardHomepage(sections)).toBe(true);
    expect(isStandardHomepage([...sections].reverse())).toBe(false);
    expect(isStandardHomepage(sections.slice(1))).toBe(false);
    expect(isStandardHomepage(sections.map((s, i) => (i ? s : { ...s, visible: false })))).toBe(false);
    expect(isStandardHomepage(sections.map((s, i) => (i ? s : { ...s, config: '{"title":"Mine"}' })))).toBe(false);
  });

  it("only replaces the stock photos a product started with", () => {
    const stock = BEFORE.images["line-shirt"].map((id) => ({ url: `https://images.unsplash.com/${id}?w=1200` }));
    expect(hasStandardImages("line-shirt", stock)).toBe(true);
    expect(hasStandardImages("line-shirt", [...stock, { url: "/uploads/own.jpg" }])).toBe(false);
    expect(hasStandardImages("line-shirt", [])).toBe(false);
    expect(hasStandardImages("draped-blouse", stock)).toBe(false);
  });

  it("has nothing left to change afterwards", () => {
    expect(settingsToChange(Object.entries(content.settings).map(([key, value]) => ({ key, value })))).toEqual([]);
    expect(isStandardHomepage(content.homepage.map((type) => ({ type, visible: true, config: "{}" })))).toBe(false);
  });
});
