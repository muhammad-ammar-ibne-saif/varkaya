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
import { authMiddleware } from "./middleware/auth";

const app = express();
const port = process.env.PORT || 4000;

app.use(cors({ origin: [process.env.ADMIN_URL || "http://localhost:3001", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"] }));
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

// Protected admin routes
app.use("/api/admin/settings", authMiddleware, settingsRouter);
app.use("/api/admin/content", authMiddleware, contentRouter);
app.use("/api/admin/products", authMiddleware, productsRouter);
app.use("/api/admin/orders", authMiddleware, ordersRouter);
app.use("/api/admin/media", authMiddleware, mediaRouter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`Varkaya API running on http://localhost:${port}`);
});
