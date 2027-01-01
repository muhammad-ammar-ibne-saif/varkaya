import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import content from "../content/varkaya.json";

const prisma = new PrismaClient();

async function main() {
  if (await prisma.adminUser.count()) {
    console.log("This database is already set up. Nothing was changed. Use db:upgrade for an existing shop.");
    return;
  }
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || adminPassword.length < 10) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) for the first admin account");
  }

  // ── Site Settings ──
  const settings = [
    { key: "brand_name", value: "VARKAYA" },
    { key: "logo_url", value: "/logo.png" },
    // The API replaces the content of the first shop once. A new shop starts with the new content.
    { key: "content_version", value: 3 },
    ...Object.entries(content.settings).map(([key, value]) => ({ key, value })),
  ];

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }

  // ── Homepage. Without a menu of its own, the shop shows its standard one ──
  await prisma.announcementBar.create({ data: { ...content.announcement, visible: true } });
  await prisma.pageSection.createMany({ data: content.homepage.map((type, order) => ({ type, order, pageSlug: "homepage", visible: true, config: "{}" })) });
  await prisma.carouselSlide.create({ data: { ...content.slide, order: 0, active: true } });

  // ── Categories and Collections ──
  const categoryIds: Record<string, string> = {};
  for (const [order, { children, ...main }] of content.categories.entries()) {
    const parent = await prisma.category.create({ data: { ...main, order } });
    for (const [i, [name, slug]] of children.entries()) categoryIds[slug] = (await prisma.category.create({ data: { name, slug, parentId: parent.id, order: i } })).id;
  }
  const collectionIds: Record<string, string> = {};
  for (const [order, c] of content.collections.entries()) collectionIds[c.slug] = (await prisma.collection.create({ data: { ...c, order, featured: true } })).id;

  // ── Products. They are "Coming soon" until they have sizes and stock ──
  // The prices of these pieces are only examples. They stay drafts until someone has checked them.
  for (const { category, images, ...product } of content.drafts) {
    await prisma.product.create({ data: { ...product, status: "draft", images: { create: images.map((url, order) => ({ url, alt: product.name, order })) }, categoryId: categoryIds[category] } });
  }
  for (const { category, collections, images, ...product } of content.products) {
    await prisma.product.create({ data: { ...product, status: product.price > 0 ? "published" : "draft", images: { create: images.map((url, order) => ({ url, alt: product.name, order })) }, categoryId: categoryIds[category], collections: { create: collections.map((slug) => ({ collectionId: collectionIds[slug] })) } } });
  }

  // ── Payment Methods ──
  const payments = [
    { method: "jazzcash", label: "JazzCash", order: 1, enabled: true },
    { method: "easypaisa", label: "EasyPaisa", order: 2, enabled: true },
    { method: "cod", label: "Cash on Delivery", order: 3, enabled: true },
  ];
  for (const p of payments) {
    await prisma.paymentMethodConfig.create({ data: p });
  }

  // ── Shipping Methods ──
  await prisma.shippingMethod.createMany({
    data: [
      { name: "Standard Delivery", description: "3-5 business days", price: 200, estimatedDays: "3-5 business days", order: 0, freeAbove: 5000 },
      { name: "Express Delivery", description: "1-2 business days", price: 500, estimatedDays: "1-2 business days", order: 1 },
    ],
  });

  // ── FAQs ──
  for (const [order, { name, icon, items }] of content.faqs.entries()) {
    await prisma.faqCategory.create({ data: { name, icon, order, items: { create: items.map(([question, answer], i) => ({ question, answer, order: i })) } } });
  }

  // ── AI Settings ──
  const aiSettings = [
    { key: "tryon_enabled", value: true },
    { key: "tryon_quality", value: "high" },
    { key: "style_match_enabled", value: true },
    { key: "search_trending_tags", value: content.searches },
  ];
  for (const s of aiSettings) {
    await prisma.aiSetting.create({ data: { key: s.key, value: s.value } });
  }

  // ── Admin User ──
  const passwordHash = await hash(adminPassword, 12);
  await prisma.adminUser.create({
    data: {
      email: adminEmail,
      passwordHash,
      name: "Super Admin",
      role: "super_admin",
    },
  });

  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
