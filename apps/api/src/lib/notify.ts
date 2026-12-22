import webpush from "web-push";
import { prisma, Prisma } from "@varkaya/database";

export const NOTIFICATION_TYPES = ["order", "payment", "stock", "customer", "finance", "alert", "social"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || "";
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || "";

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails(process.env.VAPID_EMAIL || "mailto:admin@varkaya.com", VAPID_PUBLIC, VAPID_PRIVATE);
}

async function sendPushToAll(payload: { type: string; title: string; message: string; id: string; url: string }) {
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) return;
  const subs = await prisma.pushSubscription.findMany();
  const stale: string[] = [];

  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys as { p256dh: string; auth: string } },
          JSON.stringify(payload),
          { TTL: 86400, timeout: 10_000 }
        );
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) stale.push(sub.id);
      }
    })
  );

  if (stale.length) await prisma.pushSubscription.deleteMany({ where: { id: { in: stale } } });
}

/** Saves a notification for the admin panel and pushes it to subscribed devices. */
export async function notifyAdmins(input: { type: NotificationType; title: string; message: string; data?: Record<string, unknown> }) {
  const notification = await prisma.notification.create({
    data: {
      type: input.type,
      title: input.title.slice(0, 200),
      message: input.message.slice(0, 2000),
      data: input.data as Prisma.InputJsonValue | undefined,
    },
  });
  sendPushToAll({ type: input.type, title: notification.title, message: notification.message, id: notification.id, url: "/notifications" })
    .catch((err) => console.error("Push delivery failed:", err));
  return notification;
}
