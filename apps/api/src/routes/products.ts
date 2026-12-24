import { z } from "zod";
import { prisma, Prisma } from "@varkaya/database";
import { cached, publicCache } from "../lib/cache";
import { containsText, createRouter, HttpError, parsePagination, queryString } from "../lib/http";
import { setStock } from "../lib/orders";

/** Read-only and limited to published products. Safe to expose. */
export const publicProductsRouter = createRouter();
/** Full access. Must only be mounted behind authMiddleware. */
export const productsRouter = createRouter();

const PRODUCT_STATUSES = ["draft", "published", "archived"] as const;
/** Facts that a product can have. The shop filters by fabric, fit and sleeve. */
const DETAIL_NAMES = ["Fabric", "Fit", "Sleeve", "Season", "Occasion", "Care", "Model", "Dispatch"] as const;

const factsInclude = {
  details: { select: { name: true, value: true } },
  matches: { select: { match: { select: { id: true, slug: true } } }, orderBy: { order: "asc" } },
} satisfies Prisma.ProductInclude;

export const productCardInclude = {
  images: { orderBy: { order: "asc" }, take: 1 },
  category: { select: { name: true, slug: true } },
  variants: { select: { size: true, color: true, colorHex: true, stock: true } },
  ...factsInclude,
} satisfies Prisma.ProductInclude;

const productDetailInclude = {
  images: { orderBy: { order: "asc" } },
  category: true,
  variants: true,
  ...factsInclude,
} satisfies Prisma.ProductInclude;

/** Finds each word of the search anywhere in the name, description, facts, category or designer. */
export async function searchFilter(search: string): Promise<Prisma.ProductWhereInput> {
  // Looking the few categories up first lets the database use its text index for the products.
  const { categories, designers } = await cached("search-names", 30, async () => ({
    categories: await prisma.category.findMany({ select: { id: true, name: true } }),
    designers: await prisma.designer.findMany({ select: { id: true, name: true } }),
  }));
  const named = (list: { id: string; name: string }[], word: string) => list.filter((i) => i.name.toLowerCase().includes(word.toLowerCase())).map((i) => i.id);
  return {
    AND: search.split(/\s+/).filter(Boolean).slice(0, 8).map((word) => {
      const categoryIds = named(categories, word);
      const designerIds = named(designers, word);
      return {
        OR: [
          { searchText: containsText(word) },
          ...(categoryIds.length ? [{ categoryId: { in: categoryIds } }] : []),
          ...(designerIds.length ? [{ designerId: { in: designerIds } }] : []),
        ],
      };
    }),
  };
}

export const countProducts = (where: Prisma.ProductWhereInput) => cached(`products:${JSON.stringify(where)}`, 10, () => prisma.product.count({ where }));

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
    ...(search && (await searchFilter(search))),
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
    // A comparison with another column cannot be written as text, and those lists are short.
    query.onSale === "true" ? prisma.product.count({ where }) : countProducts(where),
  ]);
  return { products, total, page, pages: Math.ceil(total / take) };
}

// ── Storefront ──

publicProductsRouter.use(publicCache(10));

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
  madeToMeasure: z.boolean(),
  details: z.partialRecord(z.enum(DETAIL_NAMES), z.string().trim().max(500)),
  /** Ids of the pieces it goes with, the best one first. */
  matches: z.array(z.string().max(50)).max(10),
  garmentTable: z.array(z.array(z.string().trim().max(50)).min(1).max(12)).min(2).max(30)
    .refine((rows) => rows.every((r) => r.length === rows[0].length), "Every row needs the same number of values").nullable(),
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
    /** The stock the form was opened with, see setStock. */
    stockWas: z.number().int().min(0).max(100_000).nullish(),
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

type Tx = Prisma.TransactionClient;

/** Writes the facts and matches that were sent, and what the search looks through. */
async function saveFacts(tx: Tx, id: string, details?: Partial<Record<string, string>>, matches?: string[]) {
  if (details) {
    await tx.productDetail.deleteMany({ where: { productId: id } });
    await tx.productDetail.createMany({ data: Object.entries(details).flatMap(([name, value]) => (value ? [{ productId: id, name, value }] : [])) });
  }
  if (matches) {
    const found = new Set((await tx.product.findMany({ where: { id: { in: matches, not: id } }, select: { id: true } })).map((p) => p.id));
    await tx.productMatch.deleteMany({ where: { productId: id } });
    await tx.productMatch.createMany({ data: [...new Set(matches)].filter((m) => found.has(m)).map((matchId, order) => ({ productId: id, matchId, order })) });
  }
  const product = await tx.product.findUniqueOrThrow({ where: { id }, select: { name: true, description: true, details: { select: { value: true } } } });
  await tx.product.update({ where: { id }, data: { searchText: [product.name, product.description, ...product.details.map((d) => d.value)].filter(Boolean).join(" ") } });
}

/** An empty table is stored as nothing, and "not sent" leaves the saved one alone. */
const tableValue = (rows: string[][] | null | undefined) => (rows === undefined ? {} : { garmentTable: rows ?? Prisma.DbNull });

productsRouter.post("/", async (req, res) => {
  const { images = [], variants = [], details, matches, garmentTable, ...data } = parseProduct(req.body);
  if (!data.name || !data.slug || data.price === undefined) throw new HttpError(400, "Name, slug and price are required");

  const { name, slug, price } = data;
  const product = await prisma.$transaction(async (tx) => {
    const { id } = await tx.product.create({
      data: {
        ...data,
        name,
        slug,
        price,
        ...tableValue(garmentTable),
        images: { create: images.map((img, order) => ({ ...img, order })) },
        variants: { create: variants.map(({ id: _id, stockWas: _was, ...variant }) => variant) },
      },
    });
    await saveFacts(tx, id, details, matches);
    return tx.product.findUniqueOrThrow({ where: { id }, include: productDetailInclude });
  });
  res.status(201).json(product);
});

productsRouter.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { images, variants, details, matches, garmentTable, ...data } = parseProduct(req.body);

  const product = await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data: { ...data, ...tableValue(garmentTable) } });
    await saveFacts(tx, id, details, matches);

    if (images) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productImage.createMany({ data: images.map((img, order) => ({ ...img, order, productId: id })) });
    }
    if (variants) {
      // Existing variants keep their id, because carts and past orders point at it.
      const existing = new Set((await tx.productVariant.findMany({ where: { productId: id }, select: { id: true } })).map((v) => v.id));
      const kept = variants.flatMap((v) => (v.id && existing.has(v.id) ? [v.id] : []));
      await tx.productVariant.deleteMany({ where: { productId: id, id: { notIn: kept } } });
      for (const { id: variantId, stock, stockWas, ...variant } of variants) {
        if (variantId && existing.has(variantId)) {
          await tx.productVariant.update({ where: { id: variantId }, data: variant });
          await setStock(tx, variantId, stock, stockWas ?? undefined);
        } else await tx.productVariant.create({ data: { ...variant, stock, productId: id } });
      }
    }
    return tx.product.findUniqueOrThrow({ where: { id }, include: productDetailInclude });
  }, { timeout: 15_000 });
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
