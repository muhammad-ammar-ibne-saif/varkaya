import { z } from "zod";
import { prisma } from "@varkaya/database";
import { breakthroughAnalysis, createExpense, generatePreviousMonthReport } from "../lib/finance";
import { createRouter, HttpError } from "../lib/http";
import { NOTIFICATION_TYPES, notifyAdmins } from "../lib/notify";
import { changeOrderStatus, pendingPayments } from "../lib/orders";
import { analyticsOverview } from "./analytics";
import { stockAlerts } from "./inventory";
import { orderStats } from "./orders";

/**
 * Everything n8n may do, and nothing else. Mounted behind the webhook secret.
 * Admin sessions expire after a day, so automations cannot use /api/admin.
 */
export const webhooksRouter = createRouter();

const stripHtml = (value: string) => value.replace(/<[^>]*>/g, "").trim();

const notificationSchema = z.object({
  type: z.enum(NOTIFICATION_TYPES),
  title: z.string().min(1).max(200).transform(stripHtml),
  message: z.string().min(1).max(2000).transform(stripHtml),
  data: z.record(z.string(), z.unknown()).optional(),
});

webhooksRouter.post("/notifications/webhook", async (req, res) => {
  const parsed = notificationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
    return;
  }
  res.status(201).json(await notifyAdmins(parsed.data));
});

webhooksRouter.post("/finance/webhook/expense", async (req, res) => {
  res.status(201).json(await createExpense(req.body));
});

webhooksRouter.post("/finance/reports/auto-generate", async (_req, res) => {
  res.json(await generatePreviousMonthReport());
});

webhooksRouter.get("/finance/breakthrough", async (req, res) => {
  const months = Math.trunc(Number(req.query.months)) || 12;
  res.json(await breakthroughAnalysis(Math.min(Math.max(months, 2), 24)));
});

webhooksRouter.get("/orders/stats", async (_req, res) => {
  res.json(await orderStats());
});

webhooksRouter.get("/orders/pending-payments", async (_req, res) => {
  res.json(await pendingPayments());
});

webhooksRouter.put("/orders/:id/status", async (req, res) => {
  const { status } = req.body ?? {};
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) throw new HttpError(404, "Order not found");

  // An automation runs on old information: never undo what a person or a payment has done since.
  if (status === "cancelled") {
    if (order.status !== "pending" || order.paymentStatus !== "pending") throw new HttpError(409, "Only unpaid pending orders can be cancelled automatically");
  } else if (status === "needs_verification") {
    if (order.status !== "confirmed" || order.paymentMethod !== "cod") throw new HttpError(409, "Only confirmed cash on delivery orders can be flagged");
  } else {
    throw new HttpError(400, "Automations may only set cancelled or needs_verification");
  }
  res.json(await changeOrderStatus(order.id, status));
});

webhooksRouter.get("/inventory/alerts", async (_req, res) => {
  res.json(await stockAlerts(100));
});

webhooksRouter.get("/analytics/overview", async (_req, res) => {
  res.json(await analyticsOverview());
});
