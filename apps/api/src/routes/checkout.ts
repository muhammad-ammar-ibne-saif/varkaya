import { randomBytes } from "crypto";
import { z } from "zod";
import { prisma, Prisma } from "@varkaya/database";
import { CustomerRequest, customerAuthMiddleware, optionalCustomer } from "../middleware/customer-auth";
import { orderLimiter, promoLimiter } from "../middleware/rate-limit";
import { createRouter, HttpError } from "../lib/http";
import { clearCache } from "../lib/cache";
import { orderEmail } from "../lib/email";
import { emailJob, saveJobs, startWaitingJobs, webhookJob } from "../lib/jobs";
import { notifyAdmins } from "../lib/notify";
import { alertLowStock, takeStock } from "../lib/orders";
import { enabledPaymentMethods, PAYMENT_METHODS, walletInstructions } from "../lib/payments";
import { findPromotion, promotionDiscount } from "../lib/promotions";

export const checkoutRouter = createRouter();

const optionalText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

const checkoutSchema = z.object({
  items: z.array(z.object({
    productId: z.string().max(50),
    variantId: z.string().max(50).optional(),
    size: optionalText(50),
    color: optionalText(50),
    customSize: optionalText(300),
    quantity: z.number().int().min(1).max(20),
  })).min(1).max(50),
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().trim().toLowerCase().email().max(254),
  customerPhone: optionalText(20),
  shippingAddress: z.object({
    fullName: z.string().trim().min(1).max(100),
    address: z.string().trim().min(1).max(500),
    city: z.string().trim().min(1).max(100),
    province: z.string().trim().min(1).max(100),
    postalCode: optionalText(20),
    phone: z.string().trim().min(1).max(20),
  }),
  paymentMethod: z.enum(PAYMENT_METHODS),
  shippingMethodId: z.string().max(50).optional(),
  promoCode: optionalText(50),
  notes: optionalText(1000),
  /** The total the shopper was shown. */
  expectedTotal: z.number().finite().optional(),
  /** Stays the same when the browser sends one order again, for example after the connection dropped. */
  checkoutId: z.string().uuid().optional(),
});

function generateOrderNumber(): string {
  return `VK-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

type SavedOrder = Prisma.OrderGetPayload<{ include: { items: true } }>;
type PaymentMethodInfo = Awaited<ReturnType<typeof enabledPaymentMethods>>[number];

/** What the shopper sees after ordering. */
function orderReply(order: SavedOrder, method: PaymentMethodInfo | undefined) {
  const amount = Number(order.advanceDue ?? order.total);
  const payment = order.paymentMethod === "cod" || !method ? undefined : {
    method: order.paymentMethod,
    amount,
    status: "pending",
    instructions: walletInstructions(method, { orderNumber: order.orderNumber, amount, balance: Number(order.total) - amount }),
  };
  return { order, payment };
}

checkoutRouter.post("/", orderLimiter, optionalCustomer, async (req: CustomerRequest, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check your order details", details: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;

  // The same checkout again: answer with the order that was saved the first time.
  const savedBefore = async () => {
    if (!data.checkoutId) return null;
    const order = await prisma.order.findUnique({ where: { idempotencyKey: data.checkoutId }, include: { items: true } });
    return order?.customerEmail === data.customerEmail ? order : null;
  };
  const replyAgain = async (order: SavedOrder) =>
    res.json(orderReply(order, (await enabledPaymentMethods()).find((m) => m.method === order.paymentMethod)));
  const earlier = await savedBefore();
  if (earlier) {
    await replyAgain(earlier);
    return;
  }

  const [products, shippingMethods, paymentMethods, promo] = await Promise.all([
    prisma.product.findMany({
      where: { id: { in: data.items.map((i) => i.productId) }, status: "published" },
      include: { variants: true },
    }),
    prisma.shippingMethod.findMany({ where: { enabled: true }, orderBy: { order: "asc" } }),
    enabledPaymentMethods(),
    data.promoCode ? findPromotion(data.promoCode) : null,
  ]);

  // Names, prices and variants come from the database. The browser only says what was picked.
  const lines = data.items.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) throw new HttpError(400, "An item in your cart is no longer available. Please remove it and try again.");
    const base = { productId: product.id, name: product.name, quantity: item.quantity, price: Number(product.price), color: item.color };

    if (!product.variants.length) throw new HttpError(400, `${product.name} is not for sale yet.`);
    if (item.customSize) return { ...base, size: "Custom", customSize: item.customSize, variantId: undefined };

    const variant = item.variantId
      ? product.variants.find((v) => v.id === item.variantId)
      : product.variants.find((v) => (v.size ?? undefined) === item.size && (v.color ?? undefined) === item.color);
    if (!variant) {
      throw new HttpError(400, `Please choose a size and colour for ${product.name}.`);
    }
    // takeStock below decides. Saying no here already keeps a rush on a sold-out piece away from the queue.
    if (variant.stock === 0) throw new HttpError(409, `${product.name} is out of stock.`);
    return { ...base, size: variant.size ?? undefined, color: variant.color ?? undefined, customSize: undefined, variantId: variant.id };
  });

  const paymentMethod = paymentMethods.find((m) => m.method === data.paymentMethod);
  if (!paymentMethod) throw new HttpError(400, "This payment method is not available right now.");

  const rupees = (n: number) => Math.round(n * 100) / 100;
  const subtotal = rupees(lines.reduce((sum, l) => sum + l.price * l.quantity, 0));
  const discount = data.promoCode ? promotionDiscount(promo, subtotal) : 0;

  const shipping = data.shippingMethodId ? shippingMethods.find((m) => m.id === data.shippingMethodId) : shippingMethods[0];
  if (data.shippingMethodId && !shipping) throw new HttpError(400, "This delivery option is not available right now.");
  const freeShipping = shipping?.freeAbove != null && subtotal >= Number(shipping.freeAbove);
  const shippingCost = shipping && !freeShipping ? Number(shipping.price) : 0;
  const total = rupees(subtotal - discount + shippingCost);

  if (data.expectedTotal !== undefined && Math.abs(data.expectedTotal - total) > 1) {
    throw new HttpError(409, "The price of your order has changed. Please check the new total and place your order again.");
  }

  const customSubtotal = lines.filter((l) => l.customSize).reduce((sum, l) => sum + l.price * l.quantity, 0);
  if (customSubtotal > 0 && data.paymentMethod === "cod") {
    throw new HttpError(400, "Custom-sized items need a 50% advance. Please pay with JazzCash or EasyPaisa.");
  }
  const advanceDue = customSubtotal > 0 ? Math.min(Math.round(customSubtotal / 2), total) : null;

  const stockLines = lines.flatMap((l) => (l.variantId ? [{ variantId: l.variantId, quantity: l.quantity, name: l.name }] : []));

  // Stock, promo use, order and its messages succeed together or not at all.
  const placeOrder = () => prisma.$transaction(async (tx) => {
    await takeStock(tx, stockLines);
    if (promo) {
      const { count } = await tx.promotion.updateMany({
        where: { id: promo.id, active: true, ...(promo.maxUses !== null && { usedCount: { lt: promo.maxUses } }) },
        data: { usedCount: { increment: 1 } },
      });
      if (count === 0) throw new HttpError(400, "This promo code has been fully redeemed");
    }
    if (req.customerId) {
      await tx.cartItem.deleteMany({ where: { cart: { customerId: req.customerId } } });
      await tx.cart.updateMany({ where: { customerId: req.customerId }, data: { convertedAt: new Date() } });
    }
    const order = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        idempotencyKey: data.checkoutId,
        promoCode: promo?.code,
        promotionId: promo?.id,
        status: data.paymentMethod === "cod" ? "confirmed" : "pending",
        customerId: req.customerId ?? null,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone ?? data.shippingAddress.phone,
        shippingAddress: data.shippingAddress,
        paymentMethod: data.paymentMethod,
        subtotal, shippingCost, discount, total, advanceDue,
        notes: data.notes,
        items: { create: lines },
      },
      include: { items: true },
    });

    const event = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      items: lines,
      subtotal, shippingCost, discount, total, advanceDue,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      status: order.status,
      shippingAddress: data.shippingAddress,
      createdAt: order.createdAt,
    };
    await saveJobs([
      emailJob(orderEmail(order.customerEmail, {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        items: lines,
        subtotal, shippingCost, discount, total,
        paymentLabel: paymentMethod.label,
        paymentInstructions: orderReply(order, paymentMethod).payment?.instructions,
        shippingAddress: data.shippingAddress,
      })),
      webhookJob("varkaya-order", event),
      // n8n allows only one active workflow per address, so the follow-up of COD orders has its own.
      order.paymentMethod === "cod" ? webhookJob("varkaya-order-cod", event) : null,
    ], tx);
    return order;
    // In a rush, waiting a few seconds is better than being turned away.
  }, { timeout: 15_000, maxWait: 12_000 });

  let order: SavedOrder;
  try {
    order = await placeOrder();
  } catch (err) {
    // The same checkout arrived twice at once. The other one won, and this one changed nothing.
    const other = await savedBefore();
    if (!other) throw err;
    await replyAgain(other);
    return;
  }

  clearCache();
  res.status(201).json(orderReply(order, paymentMethod));

  // The order is saved. Nothing below may affect what the shopper sees.
  startWaitingJobs();
  notifyAdmins({
    type: "order",
    title: `New order ${order.orderNumber}`,
    message: `${order.customerName} · Rs. ${total.toLocaleString("en-US")} · ${paymentMethod.label} · ${data.shippingAddress.city}`,
    data: { orderId: order.id },
  }).catch((err) => console.error("Order notification failed:", err));
  alertLowStock(stockLines).catch((err) => console.error("Low stock alert failed:", err));
});

checkoutRouter.get("/shipping-methods", async (_req, res) => {
  res.json(await prisma.shippingMethod.findMany({ where: { enabled: true }, orderBy: { order: "asc" } }));
});

checkoutRouter.get("/payment-methods", async (_req, res) => {
  res.json((await enabledPaymentMethods()).map(({ method, label, icon }) => ({ method, label, icon })));
});

const promoSchema = z.object({ code: z.string().trim().min(1).max(50), subtotal: z.number().finite().min(0).max(1_000_000_000) });

checkoutRouter.post("/validate-promo", promoLimiter, async (req, res) => {
  const parsed = promoSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Enter a promo code");
  const promo = await findPromotion(parsed.data.code);
  const discount = promotionDiscount(promo, parsed.data.subtotal);
  res.json({ valid: true, code: promo!.code, discount, type: promo!.type, value: Number(promo!.value) });
});

const trackSchema = z.object({ orderNumber: z.string().trim().toUpperCase().min(5).max(40), email: z.string().trim().toLowerCase().email().max(254) });

// For guests. Needs both the order number and the email, and returns no address or phone.
checkoutRouter.post("/track", promoLimiter, async (req, res) => {
  const parsed = trackSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Enter your order number and email address");
  const order = await prisma.order.findUnique({
    // Compared exactly: in a "like" comparison, "_" would match any letter and make an address easy to guess.
    where: { orderNumber: parsed.data.orderNumber, customerEmail: parsed.data.email },
    select: {
      orderNumber: true, status: true, paymentMethod: true, paymentStatus: true, trackingNumber: true, total: true, createdAt: true,
      items: { select: { name: true, quantity: true, size: true, color: true } },
    },
  });
  if (!order) throw new HttpError(404, "No order matches that number and email");
  res.json(order);
});

// ── Signed-in customers ──

const firstImage = { images: { take: 1, orderBy: { order: "asc" } } } as const;

checkoutRouter.get("/my-orders", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const [orders, paymentMethods] = await Promise.all([
    prisma.order.findMany({
      where: { customerId: req.customerId! },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { items: { include: { product: { include: firstImage } } } },
    }),
    enabledPaymentMethods(),
  ]);
  res.json(orders.map((order) => {
    const method = paymentMethods.find((m) => m.method === order.paymentMethod);
    const unpaid = order.paymentMethod !== "cod" && order.paymentStatus === "pending" && order.status === "pending";
    const amount = Number(order.advanceDue ?? order.total);
    return {
      ...order,
      // Shoppers who closed the confirmation page still need to know where to pay.
      paymentInstructions: unpaid && method
        ? walletInstructions(method, { orderNumber: order.orderNumber, amount, balance: Number(order.total) - amount })
        : null,
    };
  }));
});

checkoutRouter.get("/wishlist", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  res.json(await prisma.wishlistItem.findMany({
    where: { customerId: req.customerId!, product: { status: "published" } },
    include: { product: { include: { ...firstImage, variants: true, designer: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  }));
});

checkoutRouter.post("/wishlist/:productId", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const entry = { customerId: req.customerId!, productId: req.params.productId as string };
  const { count } = await prisma.wishlistItem.deleteMany({ where: entry });
  if (count === 0) {
    await prisma.wishlistItem.upsert({ where: { customerId_productId: entry }, update: {}, create: entry });
  }
  res.json({ wishlisted: count === 0 });
});

checkoutRouter.get("/wishlist/check/:productId", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const item = await prisma.wishlistItem.findUnique({
    where: { customerId_productId: { customerId: req.customerId!, productId: req.params.productId as string } },
  });
  res.json({ wishlisted: !!item });
});
