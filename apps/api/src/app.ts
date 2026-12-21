import express from "express";
import cors from "cors";
import { contentRouter } from "./routes/content";
import { productsRouter } from "./routes/products";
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
import { authMiddleware } from "./middleware/auth";

const app = express();

const allowedOrigins = [
  ...new Set([
    process.env.ADMIN_URL || "http://localhost:3001",
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    "http://localhost:3000",
    "http://localhost:3001",
  ].map((u) => u.replace(/\/+$/, "")))
];
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static("uploads"));

// Public routes (frontend fetches these)
app.use("/api/content", contentRouter);
app.use("/api/products", productsRouter);

// Auth routes
app.use("/api/auth", authRouter);
app.use("/api/customer", customerAuthRouter);

// Checkout & customer routes (public + authenticated)
app.use("/api/checkout", checkoutRouter);
app.use("/api/cart", cartRouter);

// AI routes (public)
app.use("/api/ai", aiRouter);

// Protected admin routes
app.use("/api/admin/settings", authMiddleware, settingsRouter);
app.use("/api/admin/content", authMiddleware, contentRouter);
app.use("/api/admin/products", authMiddleware, productsRouter);
app.use("/api/admin/orders", authMiddleware, ordersRouter);
app.use("/api/admin/media", authMiddleware, mediaRouter);
app.use("/api/admin/inventory", authMiddleware, inventoryRouter);
app.use("/api/admin/analytics", authMiddleware, analyticsRouter);
app.use("/api/admin/finance", authMiddleware, financeRouter);

app.use("/api/admin/notifications", authMiddleware, notificationsRouter);

// n8n webhooks (no JWT, used by automation)
app.use("/api/webhook/finance", financeRouter);
app.use("/api/webhook/notifications", notificationsRouter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default app;
