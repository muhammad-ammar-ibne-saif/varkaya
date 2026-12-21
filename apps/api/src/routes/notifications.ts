import { Router } from "express";
import webpush from "web-push";
import { prisma } from "@varkaya/database";

export const notificationsRouter = Router();

const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || "";
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || "";
const VAPID_EMAIL = process.env.VAPID_EMAIL || "mailto:admin@varkaya.com";

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails(VAPID_EMAIL, VAPID_PUBLIC, VAPID_PRIVATE);
}

async function sendPushToAll(payload: { type: string; title: string; message: string; id?: string; url?: string }) {
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) return;
  const subs = await prisma.pushSubscription.findMany();
  const stale: string[] = [];

  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys as { p256dh: string; auth: string } },
          JSON.stringify(payload),
          { TTL: 86400 }
        );
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          stale.push(sub.id);
        }
      }
    })
  );

  if (stale.length) {
    await prisma.pushSubscription.deleteMany({ where: { id: { in: stale } } });
  }
}

// ─── List notifications ──────────────────────────────────────

notificationsRouter.get("/", async (req, res) => {
  try {
    const { read, type, page = "1", limit = "20" } = req.query;
    const take = Math.min(Number(limit), 50);
    const skip = (Number(page) - 1) * take;

    const where: Record<string, unknown> = {};
    if (read === "true") where.read = true;
    if (read === "false") where.read = false;
    if (type) where.type = type;

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, take, skip }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { read: false } }),
    ]);

    res.json({ notifications, total, unreadCount, page: Number(page), pages: Math.ceil(total / take) });
  } catch (err) {
    console.error("List notifications error:", err);
    res.status(500).json({ error: "Failed to list notifications" });
  }
});

// ─── Mark read ───────────────────────────────────────────────

notificationsRouter.put("/:id/read", async (req, res) => {
  try {
    const notification = await prisma.notification.update({
      where: { id: req.params.id },
      data: { read: true },
    });
    res.json(notification);
  } catch (err) {
    console.error("Mark read error:", err);
    res.status(500).json({ error: "Failed to mark notification as read" });
  }
});

notificationsRouter.put("/read-all", async (_req, res) => {
  try {
    await prisma.notification.updateMany({ where: { read: false }, data: { read: true } });
    res.json({ success: true });
  } catch (err) {
    console.error("Mark all read error:", err);
    res.status(500).json({ error: "Failed to mark all as read" });
  }
});

// ─── Delete ──────────────────────────────────────────────────

notificationsRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.notification.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    console.error("Delete notification error:", err);
    res.status(500).json({ error: "Failed to delete notification" });
  }
});

// ─── VAPID public key (for frontend subscription) ───────────

notificationsRouter.get("/vapid-public-key", (_req, res) => {
  res.json({ publicKey: VAPID_PUBLIC });
});

// ─── Push subscribe / unsubscribe ────────────────────────────

notificationsRouter.post("/push-subscribe", async (req, res) => {
  try {
    const { subscription } = req.body;
    if (!subscription?.endpoint || !subscription?.keys) {
      return res.status(400).json({ error: "Invalid subscription" });
    }

    await prisma.pushSubscription.upsert({
      where: { endpoint: subscription.endpoint },
      update: { keys: subscription.keys },
      create: {
        endpoint: subscription.endpoint,
        keys: subscription.keys,
        adminId: (req as unknown as { admin?: { id: string } }).admin?.id || null,
      },
    });

    res.json({ success: true });
  } catch (err) {
    console.error("Push subscribe error:", err);
    res.status(500).json({ error: "Failed to subscribe" });
  }
});

notificationsRouter.post("/push-unsubscribe", async (req, res) => {
  try {
    const { endpoint } = req.body;
    if (!endpoint) return res.status(400).json({ error: "endpoint required" });
    await prisma.pushSubscription.deleteMany({ where: { endpoint } });
    res.json({ success: true });
  } catch (err) {
    console.error("Push unsubscribe error:", err);
    res.status(500).json({ error: "Failed to unsubscribe" });
  }
});

// ─── Webhook (n8n — no auth) + push ─────────────────────────

notificationsRouter.post("/webhook", async (req, res) => {
  try {
    const { type, title, message, data } = req.body;
    if (!type || !title || !message) {
      return res.status(400).json({ error: "type, title, and message are required" });
    }
    const notification = await prisma.notification.create({
      data: { type, title, message, data: data || null },
    });

    sendPushToAll({
      type,
      title,
      message,
      id: notification.id,
      url: "/notifications",
    }).catch(() => {});

    res.status(201).json(notification);
  } catch (err) {
    console.error("Create notification error:", err);
    res.status(500).json({ error: "Failed to create notification" });
  }
});
