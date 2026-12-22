import { createHash, timingSafeEqual } from "crypto";
import { Request, Response, NextFunction } from "express";

const digest = (value: string) => createHash("sha256").update(value).digest();

export function webhookAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    res.status(503).json({ error: "Webhook secret not configured" });
    return;
  }
  const provided = req.headers["x-webhook-secret"];
  if (typeof provided !== "string" || !timingSafeEqual(digest(provided), digest(secret))) {
    res.status(401).json({ error: "Invalid webhook secret" });
    return;
  }
  next();
}
