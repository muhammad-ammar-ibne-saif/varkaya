import { z } from "zod";
import { prisma, Prisma } from "@varkaya/database";
import { createRouter, HttpError, parsePagination, queryString } from "../lib/http";

/** Read-only and limited to published products. Safe to expose. */
export const publicProductsRouter = createRouter();
/** Full access. Must only be mounted behind authMiddleware. */
export const productsRouter = createRouter();

const PRODUCT_STATUSES = ["draft", "published", "archived"] as const;

export const productCardInclude = {
  images: { orderBy: { order: "asc" }, take: 1 },
  category: { select: { name: true, slug: true } },
  designer: { select: { name: true, slug: true } },
  variants: { select: { size: true, color: true, colorHex: true, stock: true } },
} satisfies Prisma.ProductInclude;

const productDetailInclude = {
  images: { orderBy: { order: "asc" } },
  category: true,
  designer: true,
  variants: true,
} satisfies Prisma.ProductInclude;

/** Matches each word of the search anywhere in the name, description, category or designer. */
export function searchFilter(search: string): Prisma.ProductWhereInput {
  const contains = (word: string) => ({ contains: word, mode: "insensitive" as const });
  return {
    AND: search.split(/\s+/).filter(Boolean).slice(0, 8).map((word) => ({
      OR: [
        { name: contains(word) },
        { description: contains(word) },
        { category: { name: contains(word) } },
        { designer: { name: contains(word) } },
      ],
    })),
  };
}

async function listProducts(query: Record<string, unknown>, status: Prisma.ProductWhereInput["status"]) {
  const { page, take, skip } = parsePagination(query as never, 12, 100);
  const category = queryString(query.category);
  const collection = queryString(query.collection);
  const search = queryString(query.search) ?? queryString(query.q);

  const where: Prisma.ProductWhereInput = {
    status,
    // A main category also shows what is in its sub-categories.
    ...(category && { category: { OR: [{ slug: category }, { parent: { slug: category } }] } }),
    ...(collection && { collections: { some: { collection: { slug: collection } } } }),
    ...(query.featured === "true" && { featured: true }),
    ...(query.trending === "true" && { trending: true }),
    ...(query.tryOn === "true" && { aiTryOnEnabled: true }),
    ...(query.onSale === "true" && { compareAtPrice: { gt: prisma.product.fields.price } }),
    ...(search && searchFilter(search)),
  };

  // The id keeps pages stable when several products share a price or date.
  const newest: Prisma.ProductOrderByWithRelationInput[] = [{ createdAt: "desc" }, { id: "desc" }];
  const sorts: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
    price_asc: [{ price: "asc" }, { id: "asc" }],
    price_desc: [{ price: "desc" }, { id: "asc" }],
    trending: [{ trending: "desc" }, ...newest],
    popular: [{ orderItems: { _count: "desc" } }, ...newest],
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy: sorts[String(query.sort)] ?? newest, skip, take, include: productCardInclude }),
    prisma.product.count({ where }),
  ]);
  return { products, total, page, pages: Math.ceil(total / take) };
}

// ── Storefront ──

publicProductsRouter.get("/", async (req, res) => {
  res.json(await listProducts(req.query, "published"));
});

publicProductsRouter.get("/search", async (req, res) => {
  res.json(await listProducts(req.query, "published"));
});

publicProductsRouter.get("/:slug", async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { slug: req.params.slug, status: "published" },
    include: productDetailInclude,
  });
  if (!product) throw new HttpError(404, "Product not found");
  res.json(product);
});

// ── Admin ──

productsRouter.get("/", async (req, res) => {
  const status = PRODUCT_STATUSES.find((s) => s === req.query.status);
  const all = req.query.status === "all" || req.query.status === undefined;
  res.json(await listProducts(req.query, status ?? (all ? undefined : "published")));
});

productsRouter.get("/:slug", async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { OR: [{ slug: req.params.slug }, { id: req.params.slug }] },
    include: productDetailInclude,
  });
  if (!product) throw new HttpError(404, "Product not found");
  res.json(product);
});

const optionalText = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);
const money = z.coerce.number().finite().min(0).max(10_000_000);

const productSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(300),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain letters, numbers and dashes").max(300),
  description: optionalText(20_000),
  price: money,
  compareAtPrice: z.preprocess((v) => (v === "" ? null : v), money.nullable()),
  status: z.enum(PRODUCT_STATUSES),
  categoryId: optionalText(50),
  designerId: optionalText(50),
  aiTryOnEnabled: z.boolean(),
  trending: z.boolean(),
  featured: z.boolean(),
  images: z.array(z.object({
    url: z.string().min(1).max(2048).regex(/^(https?:\/\/|\/(?!\/))/, "Invalid image address"),
    alt: optionalText(300),
  })).max(20),
  variants: z.array(z.object({
    id: z.string().max(50).nullish(),
    size: optionalText(50),
    color: optionalText(50),
    colorHex: optionalText(20),
    stock: z.coerce.number().int().min(0).max(100_000),
    sku: optionalText(100),
  })).max(100),
}).partial();

function parseProduct(body: unknown) {
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new HttpError(400, `${issue.path.join(".") || "product"}: ${issue.message}`);
  }
  return parsed.data;
}

productsRouter.post("/", async (req, res) => {
  const { images = [], variants = [], ...data } = parseProduct(req.body);
  if (!data.name || !data.slug || data.price === undefined) throw new HttpError(400, "Name, slug and price are required");

  const product = await prisma.product.create({
    data: {
      ...data,
      name: data.name,
      slug: data.slug,
      price: data.price,
      images: { create: images.map((img, order) => ({ ...img, order })) },
      variants: { create: variants.map(({ id: _id, ...variant }) => variant) },
    },
    include: productDetailInclude,
  });
  res.status(201).json(product);
});

productsRouter.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { images, variants, ...data } = parseProduct(req.body);

  const product = await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data });

    if (images) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productImage.createMany({ data: images.map((img, order) => ({ ...img, order, productId: id })) });
    }
    if (variants) {
      // Existing variants keep their id, because carts and past orders point at it.
      const existing = new Set((await tx.productVariant.findMany({ where: { productId: id }, select: { id: true } })).map((v) => v.id));
      const kept = variants.flatMap((v) => (v.id && existing.has(v.id) ? [v.id] : []));
      await tx.productVariant.deleteMany({ where: { productId: id, id: { notIn: kept } } });
      for (const { id: variantId, ...variant } of variants) {
        if (variantId && existing.has(variantId)) await tx.productVariant.update({ where: { id: variantId }, data: variant });
        else await tx.productVariant.create({ data: { ...variant, productId: id } });
      }
    }
    return tx.product.findUniqueOrThrow({ where: { id }, include: productDetailInclude });
  });
  res.json(product);
});

productsRouter.delete("/:id", async (req, res) => {
  const { id } = req.params;
  // Past orders need the product record, so a product that was sold is archived instead.
  const sold = await prisma.orderItem.count({ where: { productId: id } });
  if (sold > 0) {
    await prisma.product.update({ where: { id }, data: { status: "archived" } });
    res.json({ archived: true });
    return;
  }
  await prisma.product.delete({ where: { id } });
  res.json({ deleted: true });
});
