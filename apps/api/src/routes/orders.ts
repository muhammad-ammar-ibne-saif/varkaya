import { prisma, Prisma } from "@varkaya/database";
import { cached, clearCache } from "../lib/cache";
import { containsText, createRouter, HttpError, parsePagination, queryString } from "../lib/http";
import { startOfPktDay } from "../lib/time";
import { changeOrderStatus, ORDER_STATUSES, pendingPayments, SALE_FILTER } from "../lib/orders";

export const ordersRouter = createRouter();

const PAYMENT_STATUSES = ["pending", "paid", "refunded"];

ordersRouter.get("/", async (req, res) => {
  const { page, take, skip } = parsePagination(req.query, 20, 100);
  const status = queryString(req.query.status);
  const search = queryString(req.query.search);
  const contains = containsText(search ?? "");

  const where: Prisma.OrderWhereInput = {
    ...(status && status !== "all" && { status }),
    ...(search && { OR: [{ orderNumber: contains }, { customerName: contains }, { customerEmail: contains }, { customerPhone: contains }] }),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip, take, include: { items: true } }),
    cached(`orders:${JSON.stringify(where)}`, 15, () => prisma.order.count({ where })),
  ]);
  res.json({ orders, total, page, pages: Math.ceil(total / take) });
});

export const orderStats = () => cached("order-stats", 30, async () => {
  const [totalOrders, sales, paid, pendingOrders, todayOrders] = await Promise.all([
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { total: true }, where: SALE_FILTER }),
    prisma.order.aggregate({ _sum: { total: true }, where: { ...SALE_FILTER, paymentStatus: "paid" } }),
    prisma.order.count({ where: { status: { in: ["pending", "needs_verification"] } } }),
    prisma.order.count({ where: { createdAt: { gte: startOfPktDay() } } }),
  ]);
  return {
    totalOrders,
    totalRevenue: Number(sales._sum.total ?? 0),
    paidRevenue: Number(paid._sum.total ?? 0),
    pendingOrders,
    todayOrders,
  };
});

ordersRouter.get("/stats", async (_req, res) => {
  res.json(await orderStats());
});

// Must stay above "/:id", which would otherwise treat "pending-payments" as an order id.
ordersRouter.get("/pending-payments", async (_req, res) => {
  res.json(await pendingPayments());
});

ordersRouter.get("/:id", async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { product: { include: { images: { take: 1, orderBy: { order: "asc" } } } } } } },
  });
  if (!order) throw new HttpError(404, "Order not found");
  res.json(order);
});

ordersRouter.put("/:id/status", async (req, res) => {
  const { status, trackingNumber } = req.body ?? {};
  if (!ORDER_STATUSES.includes(status)) throw new HttpError(400, "Invalid order status");
  if (trackingNumber !== undefined && (typeof trackingNumber !== "string" || trackingNumber.length > 100)) {
    throw new HttpError(400, "Invalid tracking number");
  }
  res.json(await changeOrderStatus(req.params.id, status, trackingNumber?.trim()));
});

ordersRouter.put("/:id/payment", async (req, res) => {
  const { paymentStatus } = req.body ?? {};
  if (!PAYMENT_STATUSES.includes(paymentStatus)) throw new HttpError(400, "Invalid payment status");

  const order = await prisma.order.update({ where: { id: req.params.id }, data: { paymentStatus }, include: { items: true } });
  clearCache();
  if (paymentStatus === "paid" && order.status === "pending") {
    // Wallet orders wait for the money, so receiving it confirms the order.
    res.json(await changeOrderStatus(order.id, "confirmed"));
    return;
  }
  res.json(order);
});
