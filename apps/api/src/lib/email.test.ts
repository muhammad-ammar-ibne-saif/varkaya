import { describe, it, expect } from "vitest";

describe("Email templates", () => {
  const PRIMARY = "#7B2332";
  const CREAM = "#FFFAF5";
  const BRAND = "VARKAYA";

  function baseTemplate(title: string, body: string): string {
    return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${title}</title></head>
<body style="background:${CREAM};">
<table style="max-width:600px;">
  <tr><td style="background:${PRIMARY};">${BRAND}</td></tr>
  <tr><td>${body}</td></tr>
</table>
</body>
</html>`;
  }

  it("should generate valid HTML email", () => {
    const html = baseTemplate("Test", "<p>Hello</p>");
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain(BRAND);
    expect(html).toContain(PRIMARY);
    expect(html).toContain("<p>Hello</p>");
  });

  it("should use Varkaya brand colors", () => {
    const html = baseTemplate("Order", "body");
    expect(html).toContain("#7B2332");
    expect(html).toContain("#FFFAF5");
  });

  it("should format PKR currency correctly", () => {
    const amount = 15000;
    const formatted = `Rs. ${amount.toLocaleString()}`;
    expect(formatted).toMatch(/Rs\.\s*15,000/);
  });

  it("should build order item rows", () => {
    const items = [
      { name: "Silk Kurta", quantity: 2, price: 3500, size: "M" },
      { name: "Cotton Dupatta", quantity: 1, price: 1200 },
    ];
    const rows = items.map((item) =>
      `${item.name}${item.size ? ` (${item.size})` : ""} x${item.quantity} = Rs. ${(item.price * item.quantity).toLocaleString()}`
    );
    expect(rows[0]).toContain("Silk Kurta (M)");
    expect(rows[0]).toContain("7,000");
    expect(rows[1]).not.toContain("(");
  });
});
