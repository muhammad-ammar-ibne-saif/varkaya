import { prisma, Prisma } from "@varkaya/database";
import { HttpError } from "./http";
import { LOW_STOCK_THRESHOLD } from "./config";
import { clearCache } from "./cache";
import { statusEmail } from "./email";
import { emailJob, saveJobs, startWaitingJobs, webhookJob } from "./jobs";
import { notifyAdmins } from "./notify";

export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "needs_verification"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Cancelled orders are not sales. Used by every revenue figure so they always agree. */
export const SALE_FILTER = { status: { not: "cancelled" } } satisfies Prisma.OrderWhereInput;

interface StockLine { variantId: string; quantity: number; name: string }

/** Takes stock without ever going below zero, even when two shoppers buy the last piece together. */
export async function takeStock(tx: Prisma.TransactionClient, lines: StockLine[]) {
  // A fixed order prevents two orders from each waiting for a row the other holds.
  for (const line of [...lines].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
    const { count } = await tx.productVariant.updateMany({
      where: { id: line.variantId, stock: { gte: line.quantity } },
      data: { stock: { decrement: line.quantity } },
    });
    if (count === 0) {
      const left = (await tx.productVariant.findUnique({ where: { id: line.variantId }, select: { stock: true } }))?.stock ?? 0;
      throw new HttpError(409, left > 0 ? `Only ${left} left of ${line.name}. Please reduce the quantity.` : `${line.name} is out of stock.`);
    }
  }
}

/**
 * Saves a stock count that a person typed. "was" is the count they saw. When pieces were sold in the meantime,
 * only the difference is applied, so that saving an old page does not bring sold pieces back.
 */
export async function setStock(tx: Prisma.TransactionClient, id: string, stock: number, was?: number) {
  if (was === undefined) {
    await tx.productVariant.update({ where: { id }, data: { stock } });
    return;
  }
  if (stock === was) return;
  await tx.$executeRaw`UPDATE "product_variants" SET "stock" = GREATEST("stock" + ${stock - was}, 0) WHERE "id" = ${id}`;
}

export async function alertLowStock(lines: StockLine[]) {
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: lines.map((l) => l.variantId) }, stock: { lte: LOW_STOCK_THRESHOLD } },
    include: { product: { select: { name: true } } },
  });
  for (const v of variants) {
    const taken = lines.filter((l) => l.variantId === v.id).reduce((sum, l) => sum + l.quantity, 0);
    if (v.stock > 0 && v.stock + taken <= LOW_STOCK_THRESHOLD) continue; // already reported
    const label = [v.product.name, v.size, v.color].filter(Boolean).join(" · ");
    await notifyAdmins({
      type: "stock",
      title: v.stock === 0 ? "Out of stock" : "Low stock",
      message: v.stock === 0 ? `${label} has sold out.` : `${label}: only ${v.stock} left.`,
      data: { variantId: v.id, productId: v.productId },
    });
  }
}

export async function changeOrderStatus(id: string, status: OrderStatus, trackingNumber?: string) {
  const order = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!current) throw new HttpError(404, "Order not found");

    // Matching on the old status lets only one of two simultaneous changes move the stock.
    const { count } = await tx.order.updateMany({
      where: { id, status: current.status },
      data: {
        status,
        ...(trackingNumber !== undefined && { trackingNumber: trackingNumber || null }),
        // Cash on delivery has been collected once the parcel is delivered.
        ...(status === "delivered" && current.paymentMethod === "cod" && { paymentStatus: "paid" }),
      },
    });
    if (count === 0) throw new HttpError(409, "This order was just changed by someone else. Refresh and try again.");

    const lines = current.items.flatMap((i) => (i.variantId ? [{ variantId: i.variantId, quantity: i.quantity, name: i.name }] : []));
    if (status === "cancelled" && current.status !== "cancelled") {
      if (current.promotionId) await tx.promotion.updateMany({ where: { id: current.promotionId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
      for (const line of lines.sort((a, b) => a.variantId.localeCompare(b.variantId))) {
        await tx.productVariant.updateMany({ where: { id: line.variantId }, data: { stock: { increment: line.quantity } } });
      }
    } else if (status !== "cancelled" && current.status === "cancelled") {
      await takeStock(tx, lines);
      if (current.promotionId) await tx.promotion.updateMany({ where: { id: current.promotionId }, data: { usedCount: { increment: 1 } } });
    }

    const order = await tx.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
    if (current.status !== status) {
      await saveJobs([
        status === "needs_verification" ? null : emailJob(statusEmail(order.customerEmail, {
          customerName: order.customerName,
          orderNumber: order.orderNumber,
          status,
          trackingNumber: order.trackingNumber ?? undefined,
        })),
        webhookJob("varkaya-order-status", {
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerId: order.customerId,
          customerName: order.customerName,
          customerEmail: order.customerEmail,
          customerPhone: order.customerPhone,
          newStatus: status,
          previousStatus: current.status,
          trackingNumber: order.trackingNumber,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          total: Number(order.total),
        }),
      ], tx);
    }
    return order;
  });

  clearCache();
  startWaitingJobs();
  return order;
}

export async function pendingPayments() {
  const orders = await prisma.order.findMany({
    where: { paymentMethod: { in: ["jazzcash", "easypaisa"] }, paymentStatus: "pending", ...SALE_FILTER },
    orderBy: { createdAt: "asc" },
    take: 200,
    include: { items: true },
  });
  return orders.map((o) => ({ ...o, ageHours: Math.round(((Date.now() - o.createdAt.getTime()) / 3_600_000) * 10) / 10 }));
}
