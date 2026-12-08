import { Router } from "express";
import { prisma } from "@varkaya/database";
import { sendShippingUpdate } from "../lib/email";

export const ordersRouter = Router();

ordersRouter.get("/", async (req, res) => {
  const { status, page = "1", limit = "20" } = req.query;
  const take = Math.min(Number(limit), 50);
  const skip = (Number(page) - 1) * take;

  const where: Record<string, unknown> = {};
  if (status && status !== "all") where.status = status;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { items: true },
    }),
    prisma.order.count({ where }),
  ]);

  res.json({ orders, total, page: Number(page), pages: Math.ceil(total / take) });
});

ordersRouter.get("/stats", async (_req, res) => {
  const [totalOrders, totalRevenue, pendingOrders, todayOrders] = await Promise.all([
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { total: true }, where: { paymentStatus: "paid" } }),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.order.count({
      where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
    }),
  ]);

  res.json({
    totalOrders,
    totalRevenue: totalRevenue._sum.total || 0,
    pendingOrders,
    todayOrders,
  });
});

ordersRouter.get("/:id", async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { product: { include: { images: { take: 1 } } } } } },
  });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(order);
});

ordersRouter.put("/:id/status", async (req, res) => {
  const { status, trackingNumber } = req.body;
  const order = await prisma.order.update({
    where: { id: req.params.id },
    data: { status },
  });

  sendShippingUpdate(order.customerEmail, {
    customerName: order.customerName,
    orderNumber: order.orderNumber,
    status,
    trackingNumber,
  }).catch((err) => console.error("Failed to send status email:", err));

  res.json(order);
});
