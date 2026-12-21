import { Router } from "express";
import { prisma } from "@varkaya/database";

export const productsRouter = Router();

productsRouter.get("/", async (req, res) => {
  const { category, collection, search, status, sort, page = "1", limit = "12" } = req.query;
  const take = Math.min(Number(limit), 50);
  const skip = (Number(page) - 1) * take;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  else where.status = "published";
  if (category) where.category = { slug: category };
  if (search) where.name = { contains: search, mode: "insensitive" };
  if (collection) {
    where.collections = { some: { collection: { slug: collection } } };
  }

  let orderBy: Record<string, string> = { createdAt: "desc" };
  if (sort === "price_asc") orderBy = { price: "asc" };
  if (sort === "price_desc") orderBy = { price: "desc" };
  if (sort === "newest") orderBy = { createdAt: "desc" };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        images: { orderBy: { order: "asc" }, take: 1 },
        category: { select: { name: true, slug: true } },
        designer: { select: { name: true, slug: true } },
        variants: { select: { size: true, color: true, colorHex: true, stock: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  res.json({ products, total, page: Number(page), pages: Math.ceil(total / take) });
});

productsRouter.get("/search", async (req, res) => {
  const { q, page = "1", limit = "12" } = req.query;
  const take = Math.min(Number(limit), 50);
  const skip = (Number(page) - 1) * take;
  const query = (q as string) || "";

  const where = {
    status: "published" as const,
    OR: query
      ? [
          { name: { contains: query } },
          { description: { contains: query } },
          { category: { name: { contains: query } } },
          { designer: { name: { contains: query } } },
        ]
      : undefined,
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: {
        images: { orderBy: { order: "asc" }, take: 1 },
        category: { select: { name: true, slug: true } },
        designer: { select: { name: true, slug: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  res.json({ products, total, page: Number(page), pages: Math.ceil(total / take) });
});

productsRouter.get("/:slug", async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { slug: req.params.slug },
    include: {
      images: { orderBy: { order: "asc" } },
      category: true,
      designer: true,
      variants: true,
    },
  });
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(product);
});

productsRouter.post("/", async (req, res) => {
  try {
    const { images, variants, name, slug, description, price, compareAtPrice, status, categoryId, designerId, aiTryOnEnabled, trending, featured } = req.body;
    const product = await prisma.product.create({
      data: {
        name, slug, description,
        price: price ?? 0,
        compareAtPrice: compareAtPrice ?? null,
        status: status || "draft",
        categoryId: categoryId || null,
        designerId: designerId || null,
        aiTryOnEnabled: aiTryOnEnabled ?? false,
        trending: trending ?? false,
        featured: featured ?? false,
        images: images?.length ? { create: images.map((img: { url: string; alt?: string; order?: number }) => ({ url: img.url, alt: img.alt || "", order: img.order || 0 })) } : undefined,
        variants: variants?.length ? { create: variants.map((v: { size?: string; color?: string; colorHex?: string; stock?: number; sku?: string }) => ({ size: v.size || null, color: v.color || null, colorHex: v.colorHex || null, stock: v.stock ?? 0, sku: v.sku || null })) } : undefined,
      },
      include: { images: true, variants: true, category: true, designer: true },
    });
    res.status(201).json(product);
  } catch (err) {
    console.error("Product create error:", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to create product" });
  }
});

productsRouter.put("/:id", async (req, res) => {
  try {
    const { images, variants, name, slug, description, price, compareAtPrice, status, categoryId, designerId, aiTryOnEnabled, trending, featured } = req.body;
    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(slug !== undefined && { slug }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price }),
        ...(compareAtPrice !== undefined && { compareAtPrice }),
        ...(status !== undefined && { status }),
        ...(categoryId !== undefined && { categoryId: categoryId || null }),
        ...(designerId !== undefined && { designerId: designerId || null }),
        ...(aiTryOnEnabled !== undefined && { aiTryOnEnabled }),
        ...(trending !== undefined && { trending }),
        ...(featured !== undefined && { featured }),
      },
      include: { images: true, variants: true, category: true, designer: true },
    });
    res.json(product);
  } catch (err) {
    console.error("Product update error:", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to update product" });
  }
});

productsRouter.delete("/:id", async (req, res) => {
  await prisma.product.delete({ where: { id: req.params.id } });
  res.status(204).send();
});
