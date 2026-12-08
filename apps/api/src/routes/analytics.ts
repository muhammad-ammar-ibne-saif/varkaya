import { Router } from "express";
import { prisma } from "@varkaya/database";

export const analyticsRouter = Router();

// Dashboard overview stats
analyticsRouter.get("/overview", async (_req, res) => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalOrders,
    totalRevenue,
    monthlyOrders,
    weeklyOrders,
    totalCustomers,
    totalProducts,
    pendingOrders,
    publishedProducts,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { total: true } }),
    prisma.order.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.order.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.customer.count(),
    prisma.product.count(),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.product.count({ where: { status: "published" } }),
  ]);

  res.json({
    totalOrders,
    totalRevenue: Number(totalRevenue._sum.total) || 0,
    monthlyOrders,
    weeklyOrders,
    totalCustomers,
    totalProducts,
    pendingOrders,
    publishedProducts,
  });
});

// Revenue over time (last 30 days grouped by day)
analyticsRouter.get("/revenue", async (_req, res) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: thirtyDaysAgo } },
    select: { createdAt: true, total: true },
    orderBy: { createdAt: "asc" },
  });

  const dailyRevenue: Record<string, number> = {};
  for (let i = 0; i < 30; i++) {
    const date = new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000);
    dailyRevenue[date.toISOString().split("T")[0]] = 0;
  }

  for (const order of orders) {
    const day = order.createdAt.toISOString().split("T")[0];
    dailyRevenue[day] = (dailyRevenue[day] || 0) + Number(order.total);
  }

  res.json(Object.entries(dailyRevenue).map(([date, revenue]) => ({ date, revenue })));
});

// Top selling products
analyticsRouter.get("/top-products", async (_req, res) => {
  const topItems = await prisma.orderItem.groupBy({
    by: ["productId"],
    _sum: { quantity: true, price: true },
    _count: { id: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 10,
  });

  const productIds = topItems.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { images: { take: 1, orderBy: { order: "asc" } } },
  });

  const result = topItems.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    return {
      productId: item.productId,
      name: product?.name || "Unknown",
      image: product?.images[0]?.url,
      totalQuantity: item._sum.quantity,
      totalRevenue: Number(item._sum.price) * (item._sum.quantity || 1),
      orderCount: item._count.id,
    };
  });

  res.json(result);
});

// Orders by status
analyticsRouter.get("/order-status", async (_req, res) => {
  const statuses = await prisma.order.groupBy({
    by: ["status"],
    _count: { id: true },
  });

  res.json(statuses.map((s) => ({ status: s.status, count: s._count.id })));
});

// Recent orders (for dashboard feed)
analyticsRouter.get("/recent-orders", async (_req, res) => {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      items: { take: 3, include: { product: { select: { name: true } } } },
    },
  });

  res.json(orders);
});
