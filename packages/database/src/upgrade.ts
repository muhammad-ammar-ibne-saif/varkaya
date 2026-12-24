import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Brings the content of an existing shop up to date after "db:migrate". Safe to run more than once.
 * It adds missing payment methods and removes entries that never worked. Products, orders and customers are not touched.
 */
async function main() {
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
