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
  if (search) where.name = { contains: search };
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
  const { images, variants, ...data } = req.body;
  const product = await prisma.product.create({
    data: {
      ...data,
      images: images ? { create: images } : undefined,
      variants: variants ? { create: variants } : undefined,
    },
    include: { images: true, variants: true, category: true, designer: true },
  });
  res.status(201).json(product);
});

productsRouter.put("/:id", async (req, res) => {
  const { images, variants, ...data } = req.body;
  const product = await prisma.product.update({
    where: { id: req.params.id },
    data,
    include: { images: true, variants: true, category: true, designer: true },
  });
  res.json(product);
});

productsRouter.delete("/:id", async (req, res) => {
  await prisma.product.delete({ where: { id: req.params.id } });
  res.status(204).send();
});
