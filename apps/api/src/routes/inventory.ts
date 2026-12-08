import { Router } from "express";
import { prisma } from "@varkaya/database";

export const inventoryRouter = Router();

// Get inventory overview
inventoryRouter.get("/", async (req, res) => {
  const { status, page = "1", limit = "20" } = req.query;
  const take = Math.min(Number(limit), 50);
  const skip = (Number(page) - 1) * take;

  const products = await prisma.product.findMany({
    where: status === "low_stock" ? {
      variants: { some: { stock: { lte: 5, gt: 0 } } },
    } : status === "out_of_stock" ? {
      variants: { every: { stock: 0 } },
    } : undefined,
    orderBy: { updatedAt: "desc" },
    skip,
    take,
    include: {
      variants: { select: { id: true, size: true, color: true, stock: true, sku: true } },
      images: { take: 1, orderBy: { order: "asc" } },
    },
  });

  const enriched = products.map((p) => {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    const lowStockVariants = p.variants.filter((v) => v.stock > 0 && v.stock <= 5);
    const outOfStockVariants = p.variants.filter((v) => v.stock === 0);
    return {
      ...p,
      totalStock,
      lowStockCount: lowStockVariants.length,
      outOfStockCount: outOfStockVariants.length,
      stockStatus: totalStock === 0 ? "out_of_stock" : lowStockVariants.length > 0 ? "low_stock" : "in_stock",
    };
  });

  const total = await prisma.product.count();
  res.json({ products: enriched, total, page: Number(page), pages: Math.ceil(total / take) });
});

// Get stock summary
inventoryRouter.get("/summary", async (_req, res) => {
  const allVariants = await prisma.productVariant.findMany({ select: { stock: true } });
  const totalStock = allVariants.reduce((sum, v) => sum + v.stock, 0);
  const lowStock = allVariants.filter((v) => v.stock > 0 && v.stock <= 5).length;
  const outOfStock = allVariants.filter((v) => v.stock === 0).length;
  const totalProducts = await prisma.product.count();
  const totalVariants = allVariants.length;

  res.json({ totalStock, lowStock, outOfStock, totalProducts, totalVariants });
});

// Update variant stock
inventoryRouter.put("/variant/:variantId", async (req, res) => {
  const { stock } = req.body;
  if (typeof stock !== "number" || stock < 0) {
    res.status(400).json({ error: "Stock must be a non-negative number" });
    return;
  }

  const variant = await prisma.productVariant.update({
    where: { id: req.params.variantId },
    data: { stock },
    include: { product: { select: { name: true } } },
  });

  res.json(variant);
});

// Bulk update stock
inventoryRouter.put("/bulk", async (req, res) => {
  const { updates } = req.body;
  if (!Array.isArray(updates)) {
    res.status(400).json({ error: "Updates must be an array of { variantId, stock }" });
    return;
  }

  const results = await Promise.all(
    updates.map(({ variantId, stock }: { variantId: string; stock: number }) =>
      prisma.productVariant.update({ where: { id: variantId }, data: { stock } })
    )
  );

  res.json({ updated: results.length });
});

// Get low stock alerts
inventoryRouter.get("/alerts", async (_req, res) => {
  const lowStockProducts = await prisma.product.findMany({
    where: {
      variants: { some: { stock: { lte: 5 } } },
      status: "published",
    },
    include: {
      variants: { where: { stock: { lte: 5 } }, select: { id: true, size: true, color: true, stock: true } },
      images: { take: 1, orderBy: { order: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
  });

  res.json(lowStockProducts);
});
