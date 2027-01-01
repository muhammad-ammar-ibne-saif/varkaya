import { z } from "zod";
import { prisma, Prisma } from "@varkaya/database";
import { publicCache } from "../lib/cache";
import { createRouter, HttpError, queryString } from "../lib/http";
import { writeRoles } from "../middleware/auth";
import { promoLookupLimiter } from "../middleware/rate-limit";
import { isRunning, findPromotion } from "../lib/promotions";
import { DEFAULT_PAGES, DEFAULT_SETTINGS } from "../lib/default-content";
import { enabledPaymentMethods } from "../lib/payments";
import { productCardInclude } from "./products";

/** Admin access. Must only be mounted behind authMiddleware. */
export const contentRouter = createRouter();
/** Read-only and limited to what shoppers may see. */
export const publicContentRouter = createRouter();

// What the team page promises: an editor works on products, orders and pages, but not on money or settings.
contentRouter.use(["/settings", "/payment-methods", "/shipping-methods", "/promotions", "/ai-settings"], writeRoles("super_admin", "admin"));

/** Links are rendered as href, so script addresses must never be stored. */
function safeLink(value: unknown): void {
  if (typeof value === "string" && value.trim() && !/^(\/|#|https?:\/\/|mailto:|tel:)/i.test(value.trim())) {
    throw new HttpError(400, "Links must start with / or https://");
  }
}

// ── Site Settings ──

const siteSettings = async () => ({ ...DEFAULT_SETTINGS, ...settingsMap(await prisma.siteSetting.findMany()) });

contentRouter.get("/settings", async (_req, res) => {
  res.json(await siteSettings());
});

contentRouter.put("/settings/:key", async (req, res) => {
  const { key } = req.params;
  const { value } = req.body;
  if (value === undefined || value === null) throw new HttpError(400, "A value is required");
  // The version is written by the update itself, and setting it back would replace the content of the shop.
  if (!/^[a-z][a-z0-9_]{0,59}$/.test(key) || key === "content_version") throw new HttpError(400, "Unknown setting");
  const setting = await prisma.siteSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  res.json(setting);
});

// ── Navigation ──

contentRouter.get("/navigation", async (req, res) => {
  const location = (req.query.location as string) || "header";
  const items = await prisma.navigationItem.findMany({
    where: { location },
    orderBy: { order: "asc" },
    include: { children: { orderBy: { order: "asc" } } },
  });
  res.json(items);
});

contentRouter.get("/navigation/all", async (_req, res) => {
  const items = await prisma.navigationItem.findMany({
    orderBy: [{ location: "asc" }, { order: "asc" }],
    include: { children: { orderBy: { order: "asc" } } },
  });
  res.json(items);
});

contentRouter.post("/navigation", async (req, res) => {
  const { label, href, order, location, parentId, visible } = req.body;
  safeLink(href);
  const item = await prisma.navigationItem.create({ data: { label, href, order, location, parentId, visible } });
  res.status(201).json(item);
});

contentRouter.put("/navigation/:id", async (req, res) => {
  const { label, href, order, location, parentId, visible } = req.body;
  safeLink(href);
  const item = await prisma.navigationItem.update({
    where: { id: req.params.id },
    data: { ...(label !== undefined && { label }), ...(href !== undefined && { href }), ...(order !== undefined && { order }), ...(location !== undefined && { location }), ...(parentId !== undefined && { parentId }), ...(visible !== undefined && { visible }) },
  });
  res.json(item);
});

contentRouter.delete("/navigation/:id", async (req, res) => {
  await prisma.navigationItem.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Announcement Bar ──

contentRouter.get("/announcement", async (_req, res) => {
  // The page edits an existing bar, so make sure there is one.
  const bar = (await prisma.announcementBar.findFirst()) ?? (await prisma.announcementBar.create({ data: { text: "", visible: false } }));
  res.json(bar);
});

contentRouter.put("/announcement/:id", async (req, res) => {
  const { text, link, backgroundColor, textColor, visible } = req.body;
  safeLink(link);
  const bar = await prisma.announcementBar.update({
    where: { id: req.params.id },
    data: { ...(text !== undefined && { text }), ...(link !== undefined && { link }), ...(backgroundColor !== undefined && { backgroundColor }), ...(textColor !== undefined && { textColor }), ...(visible !== undefined && { visible }) },
  });
  res.json(bar);
});

// ── Page Sections (Homepage Builder) ──

contentRouter.get("/sections/:pageSlug", async (req, res) => {
  const sections = await prisma.pageSection.findMany({
    where: { pageSlug: req.params.pageSlug },
    orderBy: { order: "asc" },
  });
  res.json(sections);
});

contentRouter.put("/sections/:id", async (req, res) => {
  const { type, order, visible, config } = req.body;
  const section = await prisma.pageSection.update({
    where: { id: req.params.id },
    data: { ...(type !== undefined && { type }), ...(order !== undefined && { order }), ...(visible !== undefined && { visible }), ...(config !== undefined && { config }) },
  });
  res.json(section);
});

const SECTION_TYPES = [
  "hero_outfits", "collection_fan", "outfit_builder", "fitting_room", "the_cut", "clothes_rail", "golden_hour", "outfit_plan",
  "outfit_rail", "colour_studio", "made_to_order",
  "hero_carousel", "brand_features", "ai_tryon_banner", "trending_products", "featured_products", "collections_grid",
  "category_tiles", "new_collection", "wardrobe_edits", "shop_the_look", "brand_story", "gallery", "ai_features", "designer_spotlight", "promo_banner", "why_us", "text_block", "newsletter",
] as const;

contentRouter.post("/sections/:pageSlug", async (req, res) => {
  const type = z.enum(SECTION_TYPES).safeParse(req.body?.type);
  if (!type.success) throw new HttpError(400, "Unknown section type");
  const { pageSlug } = req.params;
  const last = await prisma.pageSection.aggregate({ where: { pageSlug }, _max: { order: true } });
  // Starts hidden, so an unfinished section never reaches shoppers.
  res.status(201).json(await prisma.pageSection.create({
    data: { pageSlug, type: type.data, order: (last._max.order ?? -1) + 1, visible: false },
  }));
});

contentRouter.delete("/sections/:id", async (req, res) => {
  await prisma.pageSection.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

contentRouter.put("/sections/:pageSlug/reorder", async (req, res) => {
  const parsed = z.array(z.object({ id: z.string(), order: z.number().int().min(0).max(1000) })).min(1).max(100).safeParse(req.body?.order);
  if (!parsed.success) throw new HttpError(400, "Invalid order");
  const move = (item: { id: string }, order: number) =>
    prisma.pageSection.update({ where: { id: item.id, pageSlug: req.params.pageSlug }, data: { order } });
  // Two sections may not share a position, so park them all on negative ones before the final move.
  await prisma.$transaction([
    ...parsed.data.map((item, i) => move(item, -1 - i)),
    ...parsed.data.map((item) => move(item, item.order)),
  ]);
  res.json({ success: true });
});

// ── Carousel Slides ──

contentRouter.get("/carousel", async (_req, res) => {
  const slides = await prisma.carouselSlide.findMany({
    orderBy: { order: "asc" },
  });
  res.json(slides);
});

contentRouter.post("/carousel", async (req, res) => {
  const { imageUrl, title, subtitle, ctaText, ctaLink, order, active } = req.body;
  safeLink(ctaLink);
  const slide = await prisma.carouselSlide.create({ data: { imageUrl, title, subtitle, ctaText, ctaLink, order, active } });
  res.status(201).json(slide);
});

contentRouter.put("/carousel/:id", async (req, res) => {
  const { imageUrl, title, subtitle, ctaText, ctaLink, order, active } = req.body;
  safeLink(ctaLink);
  const slide = await prisma.carouselSlide.update({
    where: { id: req.params.id },
    data: { ...(imageUrl !== undefined && { imageUrl }), ...(title !== undefined && { title }), ...(subtitle !== undefined && { subtitle }), ...(ctaText !== undefined && { ctaText }), ...(ctaLink !== undefined && { ctaLink }), ...(order !== undefined && { order }), ...(active !== undefined && { active }) },
  });
  res.json(slide);
});

contentRouter.delete("/carousel/:id", async (req, res) => {
  await prisma.carouselSlide.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Collections ──

contentRouter.get("/collections", async (_req, res) => {
  const collections = await prisma.collection.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { products: true } } },
  });
  res.json(collections);
});

contentRouter.get("/collections/:slug", async (req, res) => {
  const collection = await prisma.collection.findUnique({
    where: { slug: req.params.slug },
    include: {
      products: {
        orderBy: { order: "asc" },
        include: {
          product: {
            include: {
              images: { orderBy: { order: "asc" }, take: 1 },
              category: { select: { name: true, slug: true } },
              designer: { select: { name: true, slug: true } },
            },
          },
        },
      },
    },
  });
  if (!collection) {
    res.status(404).json({ error: "Collection not found" });
    return;
  }
  res.json({
    ...collection,
    products: collection.products
      .map((cp) => cp.product)
      .filter((p) => p.status === "published"),
  });
});

contentRouter.post("/collections", async (req, res) => {
  const { name, slug, description, imageUrl, featured, order } = req.body;
  const collection = await prisma.collection.create({ data: { name, slug, description, imageUrl, featured, order } });
  res.status(201).json(collection);
});

contentRouter.put("/collections/:id", async (req, res) => {
  const { name, slug, description, imageUrl, featured, order } = req.body;
  const collection = await prisma.collection.update({
    where: { id: req.params.id },
    data: { ...(name !== undefined && { name }), ...(slug !== undefined && { slug }), ...(description !== undefined && { description }), ...(imageUrl !== undefined && { imageUrl }), ...(featured !== undefined && { featured }), ...(order !== undefined && { order }) },
  });
  res.json(collection);
});

contentRouter.get("/collections/:id/products", async (req, res) => {
  const entries = await prisma.collectionProduct.findMany({
    where: { collectionId: req.params.id },
    orderBy: { order: "asc" },
    select: { product: { select: { id: true, name: true, status: true } } },
  });
  res.json(entries.map((e) => e.product));
});

contentRouter.put("/collections/:id/products", async (req, res) => {
  const parsed = z.array(z.string().max(50)).max(500).safeParse(req.body?.productIds);
  if (!parsed.success) throw new HttpError(400, "productIds must be a list");
  const collectionId = req.params.id;
  const productIds = [...new Set(parsed.data)];
  await prisma.$transaction([
    prisma.collectionProduct.deleteMany({ where: { collectionId } }),
    prisma.collectionProduct.createMany({ data: productIds.map((productId, order) => ({ collectionId, productId, order })) }),
  ]);
  res.json({ count: productIds.length });
});

contentRouter.delete("/collections/:id", async (req, res) => {
  await prisma.collection.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Categories ──

contentRouter.get("/categories", async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { products: true } }, children: true },
  });
  res.json(categories);
});

contentRouter.post("/categories", async (req, res) => {
  const { name, slug, description, imageUrl, parentId, order } = req.body;
  const category = await prisma.category.create({ data: { name, slug, description, imageUrl, parentId, order } });
  res.status(201).json(category);
});

contentRouter.put("/categories/:id", async (req, res) => {
  const { name, slug, description, imageUrl, parentId, order } = req.body;
  const category = await prisma.category.update({
    where: { id: req.params.id },
    data: { ...(name !== undefined && { name }), ...(slug !== undefined && { slug }), ...(description !== undefined && { description }), ...(imageUrl !== undefined && { imageUrl }), ...(parentId !== undefined && { parentId }), ...(order !== undefined && { order }) },
  });
  res.json(category);
});

contentRouter.delete("/categories/:id", async (req, res) => {
  const { id } = req.params;
  // Products and sub-categories stay; they only lose the link.
  await prisma.$transaction([
    prisma.product.updateMany({ where: { categoryId: id }, data: { categoryId: null } }),
    prisma.category.updateMany({ where: { parentId: id }, data: { parentId: null } }),
    prisma.category.delete({ where: { id } }),
  ]);
  res.status(204).send();
});

// ── Designers ──

contentRouter.get("/designers", async (_req, res) => {
  const designers = await prisma.designer.findMany({
    include: { _count: { select: { products: true } } },
  });
  res.json(designers);
});

contentRouter.get("/designers/:slug", async (req, res) => {
  const designer = await prisma.designer.findUnique({
    where: { slug: req.params.slug },
    include: {
      products: {
        where: { status: "published" },
        include: {
          images: { orderBy: { order: "asc" }, take: 1 },
          category: { select: { name: true, slug: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!designer) {
    res.status(404).json({ error: "Designer not found" });
    return;
  }
  res.json(designer);
});

contentRouter.post("/designers", async (req, res) => {
  const { name, slug, bio, university, imageUrl, portfolio, graduationYear, specialties } = req.body;
  const designer = await prisma.designer.create({ data: { name, slug, bio, university, imageUrl, portfolio, graduationYear, specialties } });
  res.status(201).json(designer);
});

contentRouter.put("/designers/:id", async (req, res) => {
  const { name, slug, bio, university, imageUrl, portfolio, graduationYear, specialties } = req.body;
  const designer = await prisma.designer.update({
    where: { id: req.params.id },
    data: { ...(name !== undefined && { name }), ...(slug !== undefined && { slug }), ...(bio !== undefined && { bio }), ...(university !== undefined && { university }), ...(imageUrl !== undefined && { imageUrl }), ...(portfolio !== undefined && { portfolio }), ...(graduationYear !== undefined && { graduationYear }), ...(specialties !== undefined && { specialties }) },
  });
  res.json(designer);
});

contentRouter.delete("/designers/:id", async (req, res) => {
  const { id } = req.params;
  await prisma.$transaction([
    prisma.product.updateMany({ where: { designerId: id }, data: { designerId: null } }),
    prisma.designer.delete({ where: { id } }),
  ]);
  res.status(204).send();
});

// ── FAQs ──

contentRouter.get("/faqs", async (_req, res) => {
  const categories = await prisma.faqCategory.findMany({
    orderBy: { order: "asc" },
    include: { items: { orderBy: { order: "asc" } } },
  });
  res.json(categories);
});

contentRouter.post("/faqs/categories", async (req, res) => {
  const { name, icon, order } = req.body;
  const cat = await prisma.faqCategory.create({ data: { name, icon, order } });
  res.status(201).json(cat);
});

contentRouter.put("/faqs/categories/:id", async (req, res) => {
  const { name, icon, order } = req.body;
  res.json(await prisma.faqCategory.update({
    where: { id: req.params.id },
    data: { ...(name !== undefined && { name }), ...(icon !== undefined && { icon }), ...(order !== undefined && { order }) },
  }));
});

contentRouter.delete("/faqs/categories/:id", async (req, res) => {
  await prisma.faqCategory.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

contentRouter.post("/faqs/entries", async (req, res) => {
  const { question, answer, order, categoryId } = req.body;
  const entry = await prisma.faqEntry.create({ data: { question, answer, order, categoryId } });
  res.status(201).json(entry);
});

contentRouter.put("/faqs/entries/:id", async (req, res) => {
  const { question, answer, order } = req.body;
  const entry = await prisma.faqEntry.update({
    where: { id: req.params.id },
    data: { ...(question !== undefined && { question }), ...(answer !== undefined && { answer }), ...(order !== undefined && { order }) },
  });
  res.json(entry);
});

contentRouter.delete("/faqs/entries/:id", async (req, res) => {
  await prisma.faqEntry.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Policy Pages ──

async function findPage(slug: string) {
  const page = await prisma.policyPage.findUnique({ where: { slug } });
  if (typeof page?.content === "string" && page.content.trim()) return page;
  const fallback = Object.hasOwn(DEFAULT_PAGES, slug) ? DEFAULT_PAGES[slug] : undefined;
  if (!fallback) throw new HttpError(404, "Page not found");
  return { slug, ...fallback, version: 0, lastUpdated: null };
}

contentRouter.get("/pages/:slug", async (req, res) => {
  res.json(await findPage(req.params.slug));
});

contentRouter.put("/pages/:slug", async (req, res) => {
  const { slug } = req.params;
  if (!Object.hasOwn(DEFAULT_PAGES, slug)) throw new HttpError(404, "Page not found");
  const parsed = z.object({ title: z.string().trim().min(1).max(200), content: z.string().max(100_000) }).safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "A title and text are required");
  const now = new Date();
  const page = await prisma.policyPage.upsert({
    where: { slug },
    update: { ...parsed.data, lastUpdated: now, publishedAt: now, version: { increment: 1 } },
    create: { slug, ...parsed.data, publishedAt: now },
  });
  res.json(page);
});

// ── Payment Methods ──

contentRouter.get("/payment-methods", async (_req, res) => {
  const methods = await prisma.paymentMethodConfig.findMany({
    orderBy: { order: "asc" },
  });
  res.json(methods);
});

contentRouter.put("/payment-methods/:id", async (req, res) => {
  const { label, icon, enabled, order } = req.body;
  let account: { accountNumber: string | null; accountName: string | null } | undefined;
  if (req.body.config !== undefined) {
    const parsed = z.object({ accountNumber: z.string().trim().max(40).optional(), accountName: z.string().trim().max(100).optional() }).safeParse(req.body.config);
    if (!parsed.success) throw new HttpError(400, "Invalid account details");
    account = { accountNumber: parsed.data.accountNumber || null, accountName: parsed.data.accountName || null };
  }
  const method = await prisma.paymentMethodConfig.update({
    where: { id: req.params.id },
    data: { ...(label !== undefined && { label }), ...(icon !== undefined && { icon }), ...(enabled !== undefined && { enabled }), ...(order !== undefined && { order }), ...account },
  });
  res.json(method);
});

// ── Shipping Methods ──

contentRouter.get("/shipping-methods", async (_req, res) => {
  const methods = await prisma.shippingMethod.findMany({
    orderBy: { order: "asc" },
  });
  res.json(methods);
});

const amount = z.union([z.number(), z.string().trim().min(1)]).transform(Number).pipe(z.number().min(0).max(1_000_000));
const shippingSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).nullish(),
  price: amount,
  estimatedDays: z.string().trim().max(100).nullish(),
  enabled: z.boolean().optional(),
  order: z.number().int().min(0).max(1000).optional(),
  freeAbove: z.preprocess((v) => (v === "" ? null : v), amount.nullable()).optional(),
});
const SHIPPING_ERROR = "Enter a name and prices of 0 or more";

contentRouter.post("/shipping-methods", async (req, res) => {
  const parsed = shippingSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, SHIPPING_ERROR);
  res.status(201).json(await prisma.shippingMethod.create({ data: parsed.data }));
});

contentRouter.delete("/shipping-methods/:id", async (req, res) => {
  await prisma.shippingMethod.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

contentRouter.put("/shipping-methods/:id", async (req, res) => {
  const parsed = shippingSchema.partial().safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, SHIPPING_ERROR);
  res.json(await prisma.shippingMethod.update({ where: { id: req.params.id }, data: parsed.data }));
});

// ── Promotions ──

contentRouter.get("/promotions", async (_req, res) => {
  const promos = await prisma.promotion.findMany({
    orderBy: { startsAt: "desc" },
  });
  res.json(promos);
});

const emptyToNull = (v: unknown) => (v === "" ? null : v);

/** A date without a time means the whole day in Pakistan: from its start, or until its end. */
const dateField = (endOfDay: boolean) =>
  z.string().max(40).transform((v, ctx) => {
    const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T${endOfDay ? "23:59:59" : "00:00:00"}+05:00` : v);
    if (Number.isNaN(date.getTime())) {
      ctx.addIssue({ code: "custom", message: "Invalid date" });
      return z.NEVER;
    }
    return date;
  });

const promotionSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,50}$/, "Code must be 3-50 letters, numbers, dashes or underscores"),
  type: z.enum(["percentage", "fixed"]),
  value: z.coerce.number().positive("Value must be more than 0").max(1_000_000),
  minOrder: z.preprocess(emptyToNull, z.coerce.number().min(0).max(10_000_000).nullable()),
  maxUses: z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(1_000_000).nullable()),
  startsAt: dateField(false),
  expiresAt: z.preprocess(emptyToNull, dateField(true).nullable()),
  active: z.boolean(),
});

function checkPercentage(type?: string, value?: number) {
  if (type === "percentage" && value !== undefined && value > 100) throw new HttpError(400, "A percentage discount cannot be more than 100");
}

contentRouter.post("/promotions", async (req, res) => {
  const parsed = promotionSchema.partial({ minOrder: true, maxUses: true, startsAt: true, expiresAt: true, active: true }).safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  checkPercentage(parsed.data.type, parsed.data.value);
  if (await findPromotion(parsed.data.code)) throw new HttpError(409, "This code already exists");
  res.status(201).json(await prisma.promotion.create({ data: parsed.data }));
});

contentRouter.put("/promotions/:id", async (req, res) => {
  const parsed = promotionSchema.partial().safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const current = await prisma.promotion.findUniqueOrThrow({ where: { id: req.params.id } });
  checkPercentage(parsed.data.type ?? current.type, parsed.data.value ?? Number(current.value));
  res.json(await prisma.promotion.update({ where: { id: current.id }, data: parsed.data }));
});

contentRouter.delete("/promotions/:id", async (req, res) => {
  await prisma.promotion.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── AI Settings ──

contentRouter.get("/ai-settings", async (_req, res) => {
  const settings = await prisma.aiSetting.findMany();
  const map: Record<string, unknown> = {};
  for (const s of settings) map[s.key] = s.value;
  res.json(map);
});

contentRouter.put("/ai-settings/:key", async (req, res) => {
  if (req.body.value === undefined || req.body.value === null) throw new HttpError(400, "A value is required");
  const setting = await prisma.aiSetting.upsert({
    where: { key: req.params.key },
    update: { value: req.body.value },
    create: { key: req.params.key, value: req.body.value },
  });
  res.json(setting);
});

// ── Public read-only routes (no auth) ──

publicContentRouter.use(publicCache(15));

const publishedCount = { _count: { select: { products: { where: { status: "published" } } } } } satisfies Prisma.CategoryInclude;
const settingsMap = (rows: { key: string; value: unknown }[]) => Object.fromEntries(rows.map((r) => [r.key, r.value]));

publicContentRouter.get("/settings", async (_req, res) => {
  res.json(await siteSettings());
});

publicContentRouter.get("/navigation", async (req, res) => {
  res.json(await prisma.navigationItem.findMany({
    where: { location: queryString(req.query.location) ?? "header", visible: true },
    orderBy: { order: "asc" },
    include: { children: { where: { visible: true }, orderBy: { order: "asc" } } },
  }));
});

publicContentRouter.get("/announcement", async (_req, res) => {
  res.json(await prisma.announcementBar.findFirst({ where: { visible: true } }));
});

publicContentRouter.get("/sections/:pageSlug", async (req, res) => {
  res.json(await prisma.pageSection.findMany({ where: { pageSlug: req.params.pageSlug, visible: true }, orderBy: { order: "asc" } }));
});

publicContentRouter.get("/carousel", async (_req, res) => {
  res.json(await prisma.carouselSlide.findMany({ where: { active: true }, orderBy: { order: "asc" } }));
});

publicContentRouter.get("/collections", async (_req, res) => {
  res.json(await prisma.collection.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { products: { where: { product: { status: "published" } } } } } },
  }));
});

publicContentRouter.get("/collections/:slug", async (req, res) => {
  const collection = await prisma.collection.findUnique({
    where: { slug: req.params.slug },
    include: {
      products: {
        where: { product: { status: "published" } },
        orderBy: { order: "asc" },
        take: 200,
        include: { product: { include: productCardInclude } },
      },
    },
  });
  if (!collection) throw new HttpError(404, "Collection not found");
  res.json({ ...collection, products: collection.products.map((cp) => cp.product) });
});

publicContentRouter.get("/categories", async (_req, res) => {
  res.json(await prisma.category.findMany({ orderBy: { order: "asc" }, include: { ...publishedCount, children: true } }));
});

publicContentRouter.get("/designers", async (_req, res) => {
  res.json(await prisma.designer.findMany({ orderBy: { name: "asc" }, include: publishedCount }));
});

publicContentRouter.get("/designers/:slug", async (req, res) => {
  const designer = await prisma.designer.findUnique({
    where: { slug: req.params.slug },
    include: { products: { where: { status: "published" }, include: productCardInclude, orderBy: { createdAt: "desc" }, take: 200 } },
  });
  if (!designer) throw new HttpError(404, "Designer not found");
  res.json(designer);
});

publicContentRouter.get("/faqs", async (_req, res) => {
  res.json(await prisma.faqCategory.findMany({ orderBy: { order: "asc" }, include: { items: { orderBy: { order: "asc" } } } }));
});

publicContentRouter.get("/pages/:slug", async (req, res) => {
  res.json(await findPage(req.params.slug));
});

// Account details stay private: shoppers only receive them with their own order.
publicContentRouter.get("/payment-methods", async (_req, res) => {
  res.json((await enabledPaymentMethods()).map(({ method, label, icon }) => ({ method, label, icon })));
});

publicContentRouter.get("/shipping-methods", async (_req, res) => {
  res.json(await prisma.shippingMethod.findMany({ where: { enabled: true }, orderBy: { order: "asc" } }));
});

// Lets a banner check that the code it advertises really works, without listing every code.
publicContentRouter.get("/promotions/:code", promoLookupLimiter, async (req, res) => {
  const promo = await findPromotion(String(req.params.code).slice(0, 50));
  if (!promo || !isRunning(promo)) throw new HttpError(404, "Promotion not found");
  res.json({ code: promo.code, type: promo.type, value: Number(promo.value) });
});

publicContentRouter.get("/ai-settings", async (_req, res) => {
  res.json(settingsMap(await prisma.aiSetting.findMany()));
});
