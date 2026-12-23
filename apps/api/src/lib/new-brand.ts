import { prisma, Prisma } from "@varkaya/database";
import content from "@varkaya/database/content/varkaya.json";

const DONE = "content_version";
const VERSION = 2;

/** What the first version of the shop was filled with. Only these entries are replaced. */
const OLD = {
  products: [
    "jhumka-earrings-set", "embroidered-velvet-clutch", "traditional-khussas", "handwoven-ajrak-stole", "pashmina-shawl", "street-style-kurta", "formal-waistcoat-set",
    "cotton-kurta-pajama", "embroidered-sherwani", "classic-white-shalwar-kameez", "party-wear-sharara", "linen-winter-collection", "organza-dupatta-set", "silk-formal-gown",
    "casual-cotton-kurti", "bridal-red-lehenga", "printed-lawn-3-piece", "embroidered-chiffon-suit", "embroidered-silk-kurta", "printed-lawn-suit",
  ],
  categories: ["women", "men", "unisex"],
  collections: ["formal-wear", "casual-chic", "bridal", "street-style", "eastern-fusion"],
  slides: ["/images/hero-1.svg", "/images/hero-2.svg", "/images/hero-3.svg"],
  menu: ["/", "/products", "/ai-try-on", "/products?tryon=true", "/contact"],
  faqs: ["Orders & Shipping", "AI Features"],
  tags: ["kurta", "formal", "bridal", "casual", "summer"],
};

/**
 * Turns the content of the first shop, a marketplace for designers, into that of Varkaya's own label. Runs once.
 * Old products are archived and old homepage sections are kept under another name, so both can be brought back.
 * Anything an admin has added stays as it is.
 */
export async function applyNewBrand(): Promise<string[] | null> {
  return prisma.$transaction(async (tx) => {
    // Two servers can start together. The second one waits here and then sees that the work is done.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(726354)`;
    const done = await tx.siteSetting.findUnique({ where: { key: DONE } });
    if (Number(done?.value) >= VERSION) return null;
    const log: string[] = [];

    for (const [key, value] of Object.entries(content.settings)) await tx.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });

    const menu = await tx.navigationItem.findMany({ where: { location: { in: ["header", "mobile"] } } });
    if (menu.length && menu.every((i) => OLD.menu.includes(i.href))) {
      await tx.navigationItem.deleteMany({ where: { id: { in: menu.map((i) => i.id) } } });
      log.push("removed the old menu, so the shop uses its standard one");
    } else await tx.navigationItem.deleteMany({ where: { href: { in: ["/ai-try-on", "/designers"] } } });

    await tx.announcementBar.updateMany({ where: { text: { startsWith: "Free Shipping on Orders Above" } }, data: content.announcement });

    await tx.carouselSlide.updateMany({ where: { imageUrl: { in: OLD.slides } }, data: { active: false } });
    if (!(await tx.carouselSlide.count({ where: { active: true } }))) await tx.carouselSlide.create({ data: { ...content.slide, order: 0, active: true } });

    await tx.pageSection.updateMany({ where: { pageSlug: "homepage" }, data: { pageSlug: "homepage-old" } });
    await tx.pageSection.createMany({ data: content.homepage.map((type, order) => ({ type, order, pageSlug: "homepage", visible: true, config: "{}" })) });

    const { count } = await tx.product.updateMany({ where: { slug: { in: OLD.products }, status: { not: "archived" } }, data: { status: "archived" } });
    log.push(`archived ${count} sample products`);
    await tx.product.updateMany({ where: { slug: { in: OLD.products } }, data: { categoryId: null, featured: false, trending: false } });
    await tx.category.deleteMany({ where: { slug: { in: OLD.categories }, products: { none: {} }, children: { none: {} } } });
    await tx.collection.deleteMany({ where: { slug: { in: OLD.collections }, products: { none: { product: { slug: { notIn: OLD.products } } } } } });

    const categoryIds: Record<string, string> = {};
    for (const [order, { children, ...main }] of content.categories.entries()) {
      const parent = await tx.category.upsert({ where: { slug: main.slug }, update: { order, description: main.description }, create: { ...main, order } });
      for (const [i, [name, slug]] of children.entries()) {
        categoryIds[slug] = (await tx.category.upsert({ where: { slug }, update: {}, create: { name, slug, parentId: parent.id, order: i } })).id;
      }
    }
    const collectionIds: Record<string, string> = {};
    for (const [order, c] of content.collections.entries()) collectionIds[c.slug] = (await tx.collection.upsert({ where: { slug: c.slug }, update: {}, create: { ...c, order, featured: true } })).id;

    for (const { category, collections, images, ...product } of content.products) {
      if (await tx.product.count({ where: { OR: [{ slug: product.slug }, { sku: product.sku }] } })) continue;
      // Without sizes the shop shows them as "Coming soon". Those without a price stay in the admin panel.
      await tx.product.create({ data: { ...product, status: product.price > 0 ? "published" : "draft", images: { create: images.map((url, order) => ({ url, alt: product.name, order })) }, categoryId: categoryIds[category], collections: { create: collections.map((slug) => ({ collectionId: collectionIds[slug] })) } } });
      log.push(`added ${product.name}`);
    }

    const tags = (await tx.aiSetting.findUnique({ where: { key: "search_trending_tags" } }))?.value;
    if (!Array.isArray(tags) || tags.every((t) => OLD.tags.includes(String(t)))) {
      const value = content.searches as Prisma.InputJsonValue;
      await tx.aiSetting.upsert({ where: { key: "search_trending_tags" }, update: { value }, create: { key: "search_trending_tags", value } });
    }

    const faqs = await tx.faqCategory.findMany();
    if (faqs.every((f) => OLD.faqs.includes(f.name))) {
      await tx.faqEntry.deleteMany({ where: { categoryId: { in: faqs.map((f) => f.id) } } });
      await tx.faqCategory.deleteMany({ where: { id: { in: faqs.map((f) => f.id) } } });
      for (const [order, { name, icon, items }] of content.faqs.entries()) {
        await tx.faqCategory.create({ data: { name, icon, order, items: { create: items.map(([question, answer], i) => ({ question, answer, order: i })) } } });
      }
    }

    await tx.siteSetting.upsert({ where: { key: DONE }, update: { value: VERSION }, create: { key: DONE, value: VERSION } });
    return log;
  }, { timeout: 60_000, maxWait: 20_000 });
}
