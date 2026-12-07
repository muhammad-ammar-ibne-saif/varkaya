import { Router } from "express";
import { prisma } from "@varkaya/database";

export const contentRouter = Router();

// ── Site Settings ──

contentRouter.get("/settings", async (_req, res) => {
  const settings = await prisma.siteSetting.findMany();
  const map: Record<string, unknown> = {};
  for (const s of settings) map[s.key] = s.value;
  res.json(map);
});

contentRouter.put("/settings/:key", async (req, res) => {
  const { key } = req.params;
  const { value } = req.body;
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
  const item = await prisma.navigationItem.create({ data: req.body });
  res.status(201).json(item);
});

contentRouter.put("/navigation/:id", async (req, res) => {
  const item = await prisma.navigationItem.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(item);
});

contentRouter.delete("/navigation/:id", async (req, res) => {
  await prisma.navigationItem.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Announcement Bar ──

contentRouter.get("/announcement", async (_req, res) => {
  const bar = await prisma.announcementBar.findFirst();
  res.json(bar);
});

contentRouter.put("/announcement/:id", async (req, res) => {
  const bar = await prisma.announcementBar.update({
    where: { id: req.params.id },
    data: req.body,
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
  const section = await prisma.pageSection.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(section);
});

contentRouter.put("/sections/:pageSlug/reorder", async (req, res) => {
  const { order } = req.body as { order: { id: string; order: number }[] };
  await prisma.$transaction(
    order.map((item) =>
      prisma.pageSection.update({
        where: { id: item.id },
        data: { order: item.order },
      })
    )
  );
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
  const slide = await prisma.carouselSlide.create({ data: req.body });
  res.status(201).json(slide);
});

contentRouter.put("/carousel/:id", async (req, res) => {
  const slide = await prisma.carouselSlide.update({
    where: { id: req.params.id },
    data: req.body,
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
  const collection = await prisma.collection.create({ data: req.body });
  res.status(201).json(collection);
});

contentRouter.put("/collections/:id", async (req, res) => {
  const collection = await prisma.collection.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(collection);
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
  const category = await prisma.category.create({ data: req.body });
  res.status(201).json(category);
});

contentRouter.put("/categories/:id", async (req, res) => {
  const category = await prisma.category.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(category);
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
  const designer = await prisma.designer.create({ data: req.body });
  res.status(201).json(designer);
});

contentRouter.put("/designers/:id", async (req, res) => {
  const designer = await prisma.designer.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(designer);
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
  const cat = await prisma.faqCategory.create({ data: req.body });
  res.status(201).json(cat);
});

contentRouter.post("/faqs/entries", async (req, res) => {
  const entry = await prisma.faqEntry.create({ data: req.body });
  res.status(201).json(entry);
});

contentRouter.put("/faqs/entries/:id", async (req, res) => {
  const entry = await prisma.faqEntry.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(entry);
});

contentRouter.delete("/faqs/entries/:id", async (req, res) => {
  await prisma.faqEntry.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Policy Pages ──

contentRouter.get("/pages/:slug", async (req, res) => {
  const page = await prisma.policyPage.findUnique({
    where: { slug: req.params.slug },
  });
  if (!page) {
    res.status(404).json({ error: "Page not found" });
    return;
  }
  res.json(page);
});

contentRouter.put("/pages/:slug", async (req, res) => {
  const page = await prisma.policyPage.upsert({
    where: { slug: req.params.slug },
    update: { ...req.body, lastUpdated: new Date(), version: { increment: 1 } },
    create: { slug: req.params.slug, ...req.body },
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
  const method = await prisma.paymentMethodConfig.update({
    where: { id: req.params.id },
    data: req.body,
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

contentRouter.put("/shipping-methods/:id", async (req, res) => {
  const method = await prisma.shippingMethod.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(method);
});

// ── Promotions ──

contentRouter.get("/promotions", async (_req, res) => {
  const promos = await prisma.promotion.findMany({
    orderBy: { createdAt: "desc" },
  });
  res.json(promos);
});

contentRouter.post("/promotions", async (req, res) => {
  const promo = await prisma.promotion.create({ data: req.body });
  res.status(201).json(promo);
});

contentRouter.put("/promotions/:id", async (req, res) => {
  const promo = await prisma.promotion.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(promo);
});

// ── AI Settings ──

contentRouter.get("/ai-settings", async (_req, res) => {
  const settings = await prisma.aiSetting.findMany();
  const map: Record<string, unknown> = {};
  for (const s of settings) map[s.key] = s.value;
  res.json(map);
});

contentRouter.put("/ai-settings/:key", async (req, res) => {
  const setting = await prisma.aiSetting.upsert({
    where: { key: req.params.key },
    update: { value: req.body.value },
    create: { key: req.params.key, value: req.body.value },
  });
  res.json(setting);
});
