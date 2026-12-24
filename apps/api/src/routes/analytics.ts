import { prisma } from "@varkaya/database";
import { cached } from "../lib/cache";
import { createRouter } from "../lib/http";
import { SALE_FILTER } from "../lib/orders";
import { pktDayKey, startOfPktDay } from "../lib/time";

export const analyticsRouter = createRouter();

const DAY = 24 * 60 * 60 * 1000;

// These add up every order, so many open dashboards share one answer. An order or a change empties it at once.
export const analyticsOverview = () => cached("overview", 30, async () => {
  const since = (days: number) => ({ createdAt: { gte: new Date(Date.now() - days * DAY) } });
  const [totalOrders, revenue, monthlyOrders, weeklyOrders, totalCustomers, totalProducts, pendingOrders, publishedProducts] = await Promise.all([
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { total: true }, where: SALE_FILTER }),
    prisma.order.count({ where: since(30) }),
    prisma.order.count({ where: since(7) }),
    prisma.customer.count(),
    prisma.product.count(),
    prisma.order.count({ where: { status: { in: ["pending", "needs_verification"] } } }),
    prisma.product.count({ where: { status: "published" } }),
  ]);
  return { totalOrders, totalRevenue: Number(revenue._sum.total ?? 0), monthlyOrders, weeklyOrders, totalCustomers, totalProducts, pendingOrders, publishedProducts };
});

analyticsRouter.get("/overview", async (_req, res) => {
  res.json(await analyticsOverview());
});

// Last 30 days, grouped by the database so the cost does not grow with the number of orders
const dailyRevenue = () => cached("daily-revenue", 30, async () => {
  const start = new Date(startOfPktDay().getTime() - 29 * DAY);
  const rows = await prisma.$queryRaw<{ day: string; revenue: number }[]>`
    SELECT to_char("createdAt" + interval '5 hours', 'YYYY-MM-DD') AS day, SUM("total")::float8 AS revenue
    FROM "orders" WHERE "createdAt" >= ${start} AND "status" <> 'cancelled'
    GROUP BY 1`;
  const byDay = new Map(rows.map((r) => [r.day, r.revenue]));
  return Array.from({ length: 30 }, (_, i) => {
    const date = pktDayKey(new Date(start.getTime() + i * DAY));
    return { date, revenue: byDay.get(date) ?? 0 };
  });
});

analyticsRouter.get("/revenue", async (_req, res) => {
  res.json(await dailyRevenue());
});

const topProducts = () => cached("top-products", 60, async () => {
  // "price" on an order line is the price of one piece, so it has to be multiplied by the quantity.
  const top = await prisma.$queryRaw<{ productId: string; totalQuantity: number; totalRevenue: number }[]>`
    SELECT i."productId", SUM(i."quantity")::int AS "totalQuantity", SUM(i."price" * i."quantity")::float8 AS "totalRevenue"
    FROM "order_items" i JOIN "orders" o ON o."id" = i."orderId"
    WHERE o."status" <> 'cancelled'
    GROUP BY i."productId" ORDER BY "totalQuantity" DESC LIMIT 10`;
  // Counting different orders is slow, so it is only done for the ones that are shown.
  const ids = top.map((t) => t.productId);
  const [products, orders] = await Promise.all([
    prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, images: { take: 1, orderBy: { order: "asc" } } } }),
    prisma.$queryRaw<{ productId: string; count: number }[]>`
      SELECT i."productId", COUNT(DISTINCT i."orderId")::int AS "count" FROM "order_items" i JOIN "orders" o ON o."id" = i."orderId"
      WHERE i."productId" = ANY(${ids}) AND o."status" <> 'cancelled' GROUP BY 1`,
  ]);
  return top.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    return { ...item, orderCount: orders.find((o) => o.productId === item.productId)?.count ?? 0, name: product?.name ?? "Unknown", image: product?.images[0]?.url };
  });
});

analyticsRouter.get("/top-products", async (_req, res) => {
  res.json(await topProducts());
});

analyticsRouter.get("/order-status", async (_req, res) => {
  const statuses = await prisma.order.groupBy({ by: ["status"], _count: { id: true } });
  res.json(statuses.map((s) => ({ status: s.status, count: s._count.id })));
});

analyticsRouter.get("/recent-orders", async (_req, res) => {
  res.json(await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { items: { take: 3, include: { product: { select: { name: true } } } } },
  }));
});
