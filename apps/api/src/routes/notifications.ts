import { z } from "zod";
import { prisma, Prisma } from "@varkaya/database";
import { createRouter, HttpError, parsePagination } from "../lib/http";
import { NOTIFICATION_TYPES, VAPID_PUBLIC } from "../lib/notify";
import { AuthRequest } from "../middleware/auth";

export const notificationsRouter = createRouter();

notificationsRouter.get("/", async (req, res) => {
  const { page, take, skip } = parsePagination(req.query, 20, 50);
  const type = NOTIFICATION_TYPES.find((t) => t === req.query.type);
  const where: Prisma.NotificationWhereInput = {
    ...(req.query.read === "true" && { read: true }),
    ...(req.query.read === "false" && { read: false }),
    ...(type && { type }),
  };
  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, take, skip }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { read: false } }),
  ]);
  res.json({ notifications, total, unreadCount, page, pages: Math.ceil(total / take) });
});

notificationsRouter.get("/vapid-public-key", (_req, res) => {
  res.json({ publicKey: VAPID_PUBLIC });
});

notificationsRouter.put("/read-all", async (_req, res) => {
  await prisma.notification.updateMany({ where: { read: false }, data: { read: true } });
  res.json({ success: true });
});

notificationsRouter.put("/:id/read", async (req, res) => {
  res.json(await prisma.notification.update({ where: { id: req.params.id }, data: { read: true } }));
});

notificationsRouter.delete("/:id", async (req, res) => {
  await prisma.notification.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

const subscriptionSchema = z.object({
  // Browsers always use https push services. This also stops the API being pointed at internal addresses.
  endpoint: z.string().url().max(2048).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(1).max(512), auth: z.string().min(1).max(512) }),
});

notificationsRouter.post("/push-subscribe", async (req: AuthRequest, res) => {
  const parsed = subscriptionSchema.safeParse(req.body?.subscription);
  if (!parsed.success) throw new HttpError(400, "Invalid subscription");
  const { endpoint, keys } = parsed.data;
  const adminId = req.adminId ?? null;
  await prisma.pushSubscription.upsert({ where: { endpoint }, update: { keys, adminId }, create: { endpoint, keys, adminId } });
  res.json({ success: true });
});

notificationsRouter.post("/push-unsubscribe", async (req: AuthRequest, res) => {
  const { endpoint } = req.body ?? {};
  if (typeof endpoint !== "string") throw new HttpError(400, "endpoint required");
  await prisma.pushSubscription.deleteMany({ where: { endpoint, adminId: req.adminId } });
  res.json({ success: true });
});
