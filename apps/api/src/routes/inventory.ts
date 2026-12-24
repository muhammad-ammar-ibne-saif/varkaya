import { z } from "zod";
import { prisma, Prisma } from "@varkaya/database";
import { LOW_STOCK_THRESHOLD } from "../lib/config";
import { containsText, createRouter, HttpError, parsePagination, queryString } from "../lib/http";
import { setStock } from "../lib/orders";

export const inventoryRouter = createRouter();

const stockField = z.number().int().min(0).max(100_000);
const LOW: Prisma.ProductVariantWhereInput = { stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } };

inventoryRouter.get("/", async (req, res) => {
  const { page, take, skip } = parsePagination(req.query, 20, 100);
  const search = queryString(req.query.search);
  const where: Prisma.ProductWhereInput = {
    ...(req.query.status === "low_stock" && { variants: { some: LOW } }),
    ...(req.query.status === "out_of_stock" && { variants: { none: { stock: { gt: 0 } } } }),
    ...(search && { name: containsText(search) }),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      skip,
      take,
      include: {
        variants: { select: { id: true, size: true, color: true, stock: true, sku: true } },
        images: { take: 1, orderBy: { order: "asc" } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  const enriched = products.map((p) => {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    const lowStockCount = p.variants.filter((v) => v.stock > 0 && v.stock <= LOW_STOCK_THRESHOLD).length;
    return {
      ...p,
      totalStock,
      lowStockCount,
      outOfStockCount: p.variants.filter((v) => v.stock === 0).length,
      stockStatus: totalStock === 0 ? "out_of_stock" : lowStockCount > 0 ? "low_stock" : "in_stock",
    };
  });
  res.json({ products: enriched, total, page, pages: Math.ceil(total / take) });
});

inventoryRouter.get("/summary", async (_req, res) => {
  const [totals, lowStock, outOfStock, totalProducts] = await Promise.all([
    prisma.productVariant.aggregate({ _sum: { stock: true }, _count: true }),
    prisma.productVariant.count({ where: LOW }),
    prisma.productVariant.count({ where: { stock: 0 } }),
    prisma.product.count(),
  ]);
  res.json({ totalStock: totals._sum.stock ?? 0, lowStock, outOfStock, totalProducts, totalVariants: totals._count });
});

inventoryRouter.put("/variant/:variantId", async (req, res) => {
  const stock = stockField.safeParse(req.body?.stock);
  if (!stock.success) throw new HttpError(400, "Stock must be a whole number from 0 to 100000");
  res.json(await prisma.productVariant.update({
    where: { id: req.params.variantId },
    data: { stock: stock.data },
    include: { product: { select: { name: true } } },
  }));
});

inventoryRouter.put("/bulk", async (req, res) => {
  const updates = z.array(z.object({ variantId: z.string().max(50), stock: stockField, was: stockField.optional() })).min(1).max(100).safeParse(req.body?.updates);
  if (!updates.success) throw new HttpError(400, "Send 1 to 100 updates, each with a variantId and a stock from 0 to 100000");
  // The same order as in a checkout, so that the two never wait for each other.
  const sorted = updates.data.sort((a, b) => a.variantId.localeCompare(b.variantId));
  await prisma.$transaction(async (tx) => {
    for (const { variantId, stock, was } of sorted) await setStock(tx, variantId, stock, was);
  }, { timeout: 15_000 });
  res.json({ updated: sorted.length });
});

export function stockAlerts(take: number) {
  const low = { stock: { lte: LOW_STOCK_THRESHOLD } };
  return prisma.product.findMany({
    where: { variants: { some: low }, status: "published" },
    include: {
      variants: { where: low, select: { id: true, size: true, color: true, stock: true } },
      images: { take: 1, orderBy: { order: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
    take,
  });
}

inventoryRouter.get("/alerts", async (req, res) => {
  res.json(await stockAlerts(parsePagination(req.query, 50, 100).take));
});
