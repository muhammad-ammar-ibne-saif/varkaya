import { prisma, Promotion } from "@varkaya/database";
import { HttpError } from "./http";

export async function findPromotion(code: string): Promise<Promotion | null> {
  // Codes are saved in capitals. Comparing them exactly matters: in a "like" comparison, "%" would match every code.
  return prisma.promotion.findUnique({ where: { code: code.trim().toUpperCase() } });
}

export function isRunning(promo: Promotion, now = new Date()): boolean {
  return promo.active && promo.startsAt <= now && (!promo.expiresAt || promo.expiresAt > now)
    && (promo.maxUses === null || promo.usedCount < promo.maxUses);
}

/** Returns the discount in whole rupees, or throws an error that can be shown to the shopper. */
export function promotionDiscount(promo: Promotion | null, subtotal: number, now = new Date()): number {
  if (!promo || !promo.active || promo.startsAt > now) throw new HttpError(400, "Invalid promo code");
  if (promo.expiresAt && promo.expiresAt <= now) throw new HttpError(400, "This promo code has expired");
  if (!isRunning(promo, now)) throw new HttpError(400, "This promo code has been fully redeemed");
  if (promo.minOrder && subtotal < Number(promo.minOrder)) {
    throw new HttpError(400, `This code needs a minimum order of Rs. ${Number(promo.minOrder).toLocaleString("en-US")}`);
  }
  const raw = promo.type === "percentage" ? subtotal * (Number(promo.value) / 100) : Number(promo.value);
  return Math.min(Math.max(Math.round(raw), 0), subtotal);
}
