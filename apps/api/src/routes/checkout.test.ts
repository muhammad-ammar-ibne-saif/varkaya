import { describe, expect, it } from "vitest";
import type { Promotion } from "@varkaya/database";
import { promotionDiscount } from "../lib/promotions";
import { walletInstructions } from "../lib/payments";
import { pktMonthRange, startOfPktDay } from "../lib/time";

const promo = (over: Record<string, unknown> = {}) => ({
  id: "p", code: "SAVE", type: "percentage", value: 10, minOrder: null, maxUses: null, usedCount: 0,
  startsAt: new Date("2020-01-01"), expiresAt: null, active: true, ...over,
}) as unknown as Promotion;

describe("promotionDiscount", () => {
  it("works out percentage and fixed discounts", () => {
    expect(promotionDiscount(promo(), 4999)).toBe(500);
    expect(promotionDiscount(promo({ type: "fixed", value: 300 }), 1000)).toBe(300);
  });
  it("never gives more than the order is worth", () => {
    expect(promotionDiscount(promo({ type: "fixed", value: 5000 }), 1200)).toBe(1200);
  });
  it.each([
    ["missing", null],
    ["inactive", promo({ active: false })],
    ["not started", promo({ startsAt: new Date("2999-01-01") })],
    ["expired", promo({ expiresAt: new Date("2021-01-01") })],
    ["used up", promo({ maxUses: 5, usedCount: 5 })],
    ["below its minimum", promo({ minOrder: 5000 })],
  ])("refuses a code that is %s", (_label, value) => {
    expect(() => promotionDiscount(value, 1000)).toThrow();
  });
});

describe("walletInstructions", () => {
  const order = { orderNumber: "VK-1", amount: 2000, balance: 2200 };
  it("names the account and the balance", () => {
    const text = walletInstructions({ label: "JazzCash", accountNumber: "0300-0000000", accountName: "Varkaya" }, order);
    expect(text).toContain("0300-0000000 (Varkaya)");
    expect(text).toContain("Rs. 2,200 is due on delivery");
  });
  it("never invents an account number", () => {
    expect(walletInstructions({ label: "JazzCash" }, order)).toContain("We will contact you");
  });
});

describe("Pakistan time", () => {
  it("starts months at midnight in Pakistan", () => {
    const range = pktMonthRange(2026, 12);
    expect(range.gte.toISOString()).toBe("2026-11-30T19:00:00.000Z");
    expect(range.lt.toISOString()).toBe("2026-12-31T19:00:00.000Z");
  });
  it("starts the day at midnight in Pakistan", () => {
    expect(startOfPktDay(new Date("2026-12-22T20:00:00Z")).toISOString()).toBe("2026-12-22T19:00:00.000Z");
  });
});
