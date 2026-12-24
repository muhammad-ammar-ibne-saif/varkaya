import express from "express";
import cors from "cors";
import { prisma } from "@varkaya/database";
import { contentRouter, publicContentRouter } from "./routes/content";
import { productsRouter, publicProductsRouter } from "./routes/products";
import { ordersRouter } from "./routes/orders";
import { mediaRouter } from "./routes/media";
import { authRouter } from "./routes/auth";
import { customerAuthRouter } from "./routes/customer-auth";
import { checkoutRouter } from "./routes/checkout";
import { settingsRouter } from "./routes/settings";
import { aiRouter } from "./routes/ai";
import { inventoryRouter } from "./routes/inventory";
import { analyticsRouter } from "./routes/analytics";
import { financeRouter } from "./routes/finance";
import { cartRouter } from "./routes/cart";
import { notificationsRouter } from "./routes/notifications";
import { webhooksRouter } from "./routes/webhooks";
import { engagementRouter } from "./routes/engagement";
import { SITE_URL } from "./lib/config";
import { clearCache } from "./lib/cache";
import { errorHandler } from "./lib/http";
import { databaseUpdateState } from "./lib/update-database";
import { activityLog } from "./middleware/activity-log";
import { authMiddleware, readRoles, writeRoles } from "./middleware/auth";
import { requestLog } from "./middleware/request-log";
import { webhookAuthMiddleware } from "./middleware/webhook-auth";
import { apiLimiter, readLimiter, webhookLimiter } from "./middleware/rate-limit";

const app = express();

// Railway and Vercel put one proxy in front of the app. Without this every visitor
// appears to have the proxy's address and they all share one rate limit.
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS ?? 1));

app.use(requestLog);

// ─── Security headers ────────────────────────────────────────
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Strict-Transport-Security", "max-age=31536000");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  // Answers can hold personal data. Public ones replace this, see publicCache.
  res.setHeader("Cache-Control", "no-store");
  next();
});

// ─── CORS ────────────────────────────────────────────────────
const origins = new Set([SITE_URL, (process.env.ADMIN_URL || "http://localhost:3001").replace(/\/+$/, "")]);
// The shop answers on both varkaya.com and www.varkaya.com
for (const origin of [...origins]) {
  const url = new URL(origin);
  if (url.hostname.startsWith("www.")) origins.add(`${url.protocol}//${url.host.slice(4)}`);
  else if (url.hostname.split(".").length === 2) origins.add(`${url.protocol}//www.${url.host}`);
}
if (process.env.NODE_ENV !== "production") {
  origins.add("http://localhost:3000").add("http://localhost:3001");
}
app.use(cors({ origin: [...origins], maxAge: 86400, exposedHeaders: ["X-Request-Id", "Retry-After"] }));
// PostgreSQL cannot store null characters, and no honest request contains one.
app.use((req, res, next) => {
  if (/%00/.test(req.url)) res.status(400).json({ error: "Malformed request" });
  else next();
});
app.use(express.json({ limit: "2mb", reviver: (_key, value) => (typeof value === "string" ? value.replaceAll("\0", "") : value) }));
app.use("/uploads", express.static("uploads", { dotfiles: "deny", maxAge: "30d", setHeaders: (res) => res.setHeader("Cache-Control", "public, max-age=2592000") }));

// ─── Health ──────────────────────────────────────────────────
app.get("/api/health", async (_req, res) => {
  const database = await prisma.$queryRaw`SELECT 1`.then(() => true, () => false);
  res.status(database ? 200 : 503).json({ status: database ? "ok" : "database unavailable", databaseUpdate: databaseUpdateState(), timestamp: new Date().toISOString() });
});

app.use("/api/", apiLimiter, readLimiter);

// ─── Storefront ──────────────────────────────────────────────
app.use("/api/content", publicContentRouter);
app.use("/api/products", publicProductsRouter);
app.use("/api/customer", customerAuthRouter);
app.use("/api/checkout", checkoutRouter);
app.use("/api/cart", cartRouter);
app.use("/api/ai", aiRouter);
app.use("/api/engagement", engagementRouter);

// ─── Admin panel ─────────────────────────────────────────────
app.use("/api/auth", authRouter);

const staff = writeRoles("super_admin", "admin", "editor");
const managers = writeRoles("super_admin", "admin");
const admin = express.Router();
admin.use(authMiddleware);
// Shoppers see a change as soon as it is saved.
admin.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") res.on("finish", clearCache);
  next();
});
admin.use("/settings", managers, activityLog("settings"), settingsRouter);
admin.use("/content", staff, activityLog("content"), contentRouter);
admin.use("/products", staff, activityLog("product"), productsRouter);
admin.use("/orders", staff, activityLog("order"), ordersRouter);
admin.use("/media", staff, activityLog("media"), mediaRouter);
admin.use("/inventory", staff, activityLog("inventory"), inventoryRouter);
admin.use("/analytics", analyticsRouter);
admin.use("/finance", readRoles("super_admin", "admin", "viewer"), managers, activityLog("finance"), financeRouter);
admin.use("/notifications", notificationsRouter);
app.use("/api/admin", admin);

// ─── n8n automations ─────────────────────────────────────────
app.use("/api/webhook", webhookLimiter, webhookAuthMiddleware, webhooksRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});
app.use(errorHandler);

export default app;
