import { isDeepStrictEqual } from "util";
import { prisma, Prisma } from "@varkaya/database";
import content from "@varkaya/database/content/varkaya.json";

const DONE = "content_version";
const VERSION = 4;

/** What the shop was filled with before it only sold formal shirts and trousers. */
export const BEFORE = {
  settings: {
    colors: { primary: "#1F1B18", background: "#FAF7F2", dark: "#1F1B18", gold: "#8C7A68", green: "#5F6656", text: "#3B342F", textLight: "#6E645C" },
    fonts: { heading: "Cormorant Garamond", body: "Inter" },
    tagline: "Contemporary dressing, designed for every season",
    footer: { about: "A contemporary women's fashion label. Everyday essentials, distinctive silhouettes and modern tailoring for every season.", note: "Designed in Pakistan" },
    seo: { title: "Varkaya | Contemporary Women's Fashion in Pakistan", description: "Shirts, polos, trousers, statement tops and modern tailoring for every season. Designed by Varkaya and delivered across Pakistan." },
  } as Record<string, unknown>,
  announcement: { backgroundColor: "#1F1B18", textColor: "#FAF7F2" },
  homepage: ["hero_carousel", "category_tiles", "new_collection", "wardrobe_edits", "shop_the_look", "brand_story", "ai_features", "gallery", "newsletter"],
  searches: ["trousers", "shirts", "polos", "wide-leg pants", "draped blouse", "skirts"],
  images: {
    "line-shirt": ["photo-1760551937420-f34b764b1256", "photo-1598992616544-87216d4f4a8b"],
    "straight-trouser": ["photo-1624468470821-04cfd6c26097", "photo-1604914509708-597b24972d0e"],
    "wide-leg-trouser": ["photo-1767362828069-3a8c5324be53", "photo-1767362829004-a2d7da9eaabf"],
  } as Record<string, string[]>,
};

/** What the shop was filled with in version 3, with the drawn clothes on a rail. */
export const LOOK_3 = {
  homepage: ["outfit_rail", "shop_the_look", "colour_studio", "made_to_order", "gallery", "newsletter"],
  searches: ["formal shirts", "straight trousers", "wide-leg trousers"],
  faqs: { category: "Preview on me", question: "What does “Preview on me” show?" },
};

/** The settings that nobody has changed since, with their new values. Those with a change of an admin are left out. */
export function settingsToChange(saved: { key: string; value: unknown }[]): [string, unknown][] {
  return Object.entries(content.settings).filter(([key]) => {
    const row = saved.find((s) => s.key === key);
    return key in BEFORE.settings && (!row || isDeepStrictEqual(row.value, BEFORE.settings[key]));
  });
}

/** True while the homepage still has the sections it was made with, in the same order, all visible and without texts of its own. */
export function isStandardHomepage(sections: { type: string; visible: boolean; config: string }[], standard = BEFORE.homepage): boolean {
  return isDeepStrictEqual(sections.map((s) => s.type), standard) && sections.every((s) => s.visible && ["", "{}"].includes(s.config.trim()));
}

/** True while a product only has the stock photos of other clothes that it started with. */
export function hasStandardImages(slug: string, images: { url: string }[]): boolean {
  const standard = BEFORE.images[slug];
  return !!standard && images.length > 0 && images.every((image) => standard.some((id) => image.url.includes(id)));
}

/**
 * Gives a shop the look and words of the formal collection. Runs once.
 * Only what still is as the shop was filled is replaced. The old homepage is kept as "homepage-v2" or "homepage-v3".
 */
export async function applyNewLook(): Promise<string[] | null> {
  return prisma.$transaction(async (tx) => {
    // Two servers can start together. The second one waits here and then sees that the work is done.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(726354)`;
    const done = await tx.siteSetting.findUnique({ where: { key: DONE } });
    const version = Number(done?.value) || 0;
    if (version >= VERSION) return null;
    const log: string[] = [];
    if (version < 3) await toVersion3(tx, log);
    await toVersion4(tx, log);
    await tx.siteSetting.upsert({ where: { key: DONE }, update: { value: VERSION }, create: { key: DONE, value: VERSION } });
    return log;
  }, { timeout: 60_000, maxWait: 20_000 });
}

/** The colours, fonts and words of the formal collection, and drawn clothes in place of stock photos. */
async function toVersion3(tx: Prisma.TransactionClient, log: string[]) {
  for (const [key, value] of settingsToChange(await tx.siteSetting.findMany())) {
    const data = value as Prisma.InputJsonValue;
    await tx.siteSetting.upsert({ where: { key }, update: { value: data }, create: { key, value: data } });
    log.push(`changed ${key}`);
  }

  const { backgroundColor, textColor } = content.announcement;
  await tx.announcementBar.updateMany({ where: BEFORE.announcement, data: { backgroundColor, textColor } });

  for (const { slug, name, images } of content.products) {
    const product = await tx.product.findUnique({ where: { slug }, include: { images: true } });
    if (!product || !hasStandardImages(slug, product.images)) continue;
    await tx.productImage.deleteMany({ where: { productId: product.id } });
    await tx.productImage.createMany({ data: images.map((url, order) => ({ url, alt: name, order, productId: product.id })) });
    log.push(`changed the pictures of ${name}`);
  }
}

/** The homepage with whole outfits and the fitting room, and the new pieces as drafts. */
async function toVersion4(tx: Prisma.TransactionClient, log: string[]) {
  const sections = await tx.pageSection.findMany({ where: { pageSlug: "homepage" }, orderBy: { order: "asc" } });
  const old = isStandardHomepage(sections, LOOK_3.homepage) ? "homepage-v3" : isStandardHomepage(sections) ? "homepage-v2" : null;
  if (old) {
    await tx.pageSection.updateMany({ where: { pageSlug: "homepage" }, data: { pageSlug: old } });
    await tx.pageSection.createMany({ data: content.homepage.map((type, order) => ({ type, order, pageSlug: "homepage", visible: true, config: "{}" })) });
    log.push("changed the homepage");
  }

  const tags = await tx.aiSetting.findUnique({ where: { key: "search_trending_tags" } });
  if ([BEFORE.searches, LOOK_3.searches].some((list) => isDeepStrictEqual(tags?.value, list))) await tx.aiSetting.update({ where: { key: "search_trending_tags" }, data: { value: content.searches } });

  // The preview on a photo became the fitting room.
  const category = await tx.faqCategory.findFirst({ where: { name: LOOK_3.faqs.category } });
  if (category) {
    await tx.faqCategory.update({ where: { id: category.id }, data: { name: "Fitting room" } });
    await tx.faqEntry.updateMany({ where: { categoryId: category.id, question: LOOK_3.faqs.question }, data: { question: "What does the fitting room show?" } });
  }

  // Their prices are only examples, so a person has to check and publish each of them.
  for (const { category: slug, images, ...product } of content.drafts) {
    if (await tx.product.count({ where: { OR: [{ slug: product.slug }, { sku: product.sku }] } })) continue;
    const place = await tx.category.findUnique({ where: { slug } });
    await tx.product.create({ data: { ...product, status: "draft", categoryId: place?.id, images: { create: images.map((url, order) => ({ url, alt: product.name, order })) } } });
    log.push(`added ${product.name} as a draft`);
  }
}
