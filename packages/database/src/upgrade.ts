import { PrismaClient } from "@prisma/client";
import { HOMEPAGE_SECTIONS } from "./homepage-sections";

const prisma = new PrismaClient();

/**
 * Brings the content of an existing shop up to date after "db:push". Safe to run more than once.
 * It adds what is missing and removes two entries that never worked. Products, orders and customers are not touched.
 */
async function main() {
  const existing = await prisma.pageSection.findMany({ where: { pageSlug: "homepage" } });
  const have = new Set(existing.map((s) => s.type));
  let order = Math.max(-1, ...existing.map((s) => s.order));
  for (const { type, config } of HOMEPAGE_SECTIONS) {
    if (have.has(type)) continue;
    // Hidden, so nothing appears in the shop before someone has looked at it under Homepage.
    await prisma.pageSection.create({ data: { type, config: JSON.stringify(config), pageSlug: "homepage", order: ++order, visible: false } });
    console.log(`Added homepage section "${type}" (hidden)`);
  }

  // The bar has its own page in the admin panel and is always at the top.
  const bars = await prisma.pageSection.deleteMany({ where: { pageSlug: "homepage", type: "announcement_bar" } });
  // Card payments were listed but never connected to a bank.
  const cards = await prisma.paymentMethodConfig.deleteMany({ where: { method: "card" } });
  console.log(`Removed ${bars.count} old announcement section(s) and ${cards.count} unusable card payment method(s)`);

  for (const [i, [method, label]] of [["cod", "Cash on Delivery"], ["jazzcash", "JazzCash"], ["easypaisa", "EasyPaisa"]].entries()) {
    await prisma.paymentMethodConfig.upsert({ where: { method }, update: {}, create: { method, label, order: i, enabled: true } });
  }
  // Try-on is part of every product page and has no page of its own.
  const links = await prisma.navigationItem.deleteMany({ where: { href: "/ai-try-on" } });
  console.log(`Removed ${links.count} menu link(s) to the old try-on page`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
