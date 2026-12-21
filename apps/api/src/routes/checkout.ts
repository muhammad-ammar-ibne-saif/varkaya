import { Router } from "express";
import { prisma } from "@varkaya/database";
import { z } from "zod";
import { CustomerRequest, customerAuthMiddleware } from "./customer-auth";
import { sendOrderConfirmation } from "../lib/email";
import { fireN8nWebhook } from "../lib/n8n";

export const checkoutRouter = Router();

const orderItemSchema = z.object({
  productId: z.string(),
  variantId: z.string().optional(),
  name: z.string(),
  size: z.string().optional(),
  color: z.string().optional(),
  quantity: z.number().int().min(1),
  price: z.number().positive(),
});

const checkoutSchema = z.object({
  items: z.array(orderItemSchema).min(1),
  customerName: z.string().min(1),
  customerEmail: z.string().email(),
  customerPhone: z.string().optional(),
  shippingAddress: z.object({
    fullName: z.string(),
    address: z.string(),
    city: z.string(),
    province: z.string(),
    postalCode: z.string().optional(),
    phone: z.string(),
  }),
  paymentMethod: z.enum(["jazzcash", "easypaisa", "cod"]),
  promoCode: z.string().optional(),
  notes: z.string().optional(),
});

function generateOrderNumber(): string {
  const prefix = "VK";
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

checkoutRouter.post("/", async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid checkout data", details: parsed.error.flatten() });
    return;
  }

  try {
  const data = parsed.data;

  const subtotal = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let discount = 0;
  if (data.promoCode) {
    const promo = await prisma.promotion.findUnique({ where: { code: data.promoCode } });
    if (promo && promo.active && (!promo.expiresAt || promo.expiresAt > new Date())) {
      if (!promo.minOrder || subtotal >= Number(promo.minOrder)) {
        if (!promo.maxUses || promo.usedCount < promo.maxUses) {
          discount = promo.type === "percentage"
            ? subtotal * (Number(promo.value) / 100)
            : Number(promo.value);
          await prisma.promotion.update({
            where: { id: promo.id },
            data: { usedCount: { increment: 1 } },
          });
        }
      }
    }
  }

  const shippingMethods = await prisma.shippingMethod.findMany({ where: { enabled: true }, orderBy: { order: "asc" } });
  const shipping = shippingMethods[0];
  let shippingCost = shipping ? Number(shipping.price) : 0;
  if (shipping?.freeAbove && subtotal >= Number(shipping.freeAbove)) {
    shippingCost = 0;
  }

  const total = subtotal - discount + shippingCost;

  const order = await prisma.order.create({
    data: {
      orderNumber: generateOrderNumber(),
      status: data.paymentMethod === "cod" ? "confirmed" : "pending",
      customerId: (req as CustomerRequest).customerId || null,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      shippingAddress: data.shippingAddress,
      paymentMethod: data.paymentMethod,
      paymentStatus: data.paymentMethod === "cod" ? "pending" : "pending",
      subtotal,
      shippingCost,
      discount,
      total,
      notes: data.notes,
      items: {
        create: data.items.map((item) => ({
          productId: item.productId,
          name: item.name,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          price: item.price,
        })),
      },
    },
    include: { items: true },
  });

  fireN8nWebhook("varkaya-order", {
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    items: data.items,
    subtotal,
    shippingCost,
    discount,
    total,
    paymentMethod: data.paymentMethod,
    paymentStatus: order.paymentStatus,
    status: order.status,
    shippingAddress: data.shippingAddress,
    createdAt: order.createdAt,
  }).catch(() => {});

  if (data.paymentMethod === "jazzcash" || data.paymentMethod === "easypaisa") {
    res.status(201).json({
      order,
      payment: {
        method: data.paymentMethod,
        amount: total,
        status: "pending",
        instructions: data.paymentMethod === "jazzcash"
          ? `Send Rs. ${total.toLocaleString()} to JazzCash account 03XX-XXXXXXX. Use order number ${order.orderNumber} as reference.`
          : `Send Rs. ${total.toLocaleString()} to EasyPaisa account 03XX-XXXXXXX. Use order number ${order.orderNumber} as reference.`,
      },
    });
    return;
  }

  sendOrderConfirmation(data.customerEmail, {
    orderNumber: order.orderNumber,
    customerName: data.customerName,
    items: data.items.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price, size: i.size, color: i.color })),
    subtotal, shippingCost, discount, total,
    paymentMethod: data.paymentMethod,
    shippingAddress: data.shippingAddress,
  }).catch((err) => console.error("Failed to send order email:", err));

  res.status(201).json({ order });
  } catch (err) {
    console.error("Checkout error:", err);
    res.status(500).json({ error: "Failed to place order. Please try again." });
  }
});

checkoutRouter.get("/shipping-methods", async (_req, res) => {
  const methods = await prisma.shippingMethod.findMany({
    where: { enabled: true },
    orderBy: { order: "asc" },
  });
  res.json(methods);
});

checkoutRouter.post("/validate-promo", async (req, res) => {
  const { code, subtotal } = req.body;
  if (!code) {
    res.status(400).json({ error: "Code required" });
    return;
  }

  const promo = await prisma.promotion.findUnique({ where: { code } });
  if (!promo || !promo.active) {
    res.status(404).json({ error: "Invalid promo code" });
    return;
  }
  if (promo.expiresAt && promo.expiresAt < new Date()) {
    res.status(400).json({ error: "Promo code expired" });
    return;
  }
  if (promo.maxUses && promo.usedCount >= promo.maxUses) {
    res.status(400).json({ error: "Promo code fully redeemed" });
    return;
  }
  if (promo.minOrder && subtotal < Number(promo.minOrder)) {
    res.status(400).json({ error: `Minimum order of Rs. ${Number(promo.minOrder).toLocaleString()} required` });
    return;
  }

  const discount = promo.type === "percentage"
    ? subtotal * (Number(promo.value) / 100)
    : Number(promo.value);

  res.json({ valid: true, discount, type: promo.type, value: Number(promo.value) });
});

// Customer order history (authenticated)
checkoutRouter.get("/my-orders", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const orders = await prisma.order.findMany({
    where: { customerId: req.customerId },
    orderBy: { createdAt: "desc" },
    include: { items: { include: { product: { include: { images: { take: 1 } } } } } },
  });
  res.json(orders);
});

// Wishlist (authenticated)
checkoutRouter.get("/wishlist", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const items = await prisma.wishlistItem.findMany({
    where: { customerId: req.customerId! },
    include: {
      product: {
        include: { images: { take: 1 }, variants: true, designer: { select: { name: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(items);
});

checkoutRouter.post("/wishlist/:productId", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const existing = await prisma.wishlistItem.findUnique({
    where: { customerId_productId: { customerId: req.customerId!, productId: req.params.productId as string } },
  });
  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    res.json({ wishlisted: false });
    return;
  }
  await prisma.wishlistItem.create({
    data: { customerId: req.customerId!, productId: req.params.productId as string },
  });
  res.json({ wishlisted: true });
});

checkoutRouter.get("/wishlist/check/:productId", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const item = await prisma.wishlistItem.findUnique({
    where: { customerId_productId: { customerId: req.customerId!, productId: req.params.productId as string } },
  });
  res.json({ wishlisted: !!item });
});
