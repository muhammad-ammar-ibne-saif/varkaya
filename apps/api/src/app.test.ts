import type { AddressInfo } from "net";
import type { Server } from "http";
import { hash } from "bcryptjs";
import jwt from "jsonwebtoken";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@varkaya/database";
import app from "./app";
import { cleanUp, emailJob, runDueJobs, saveJobs } from "./lib/jobs";

// Runs only when TEST_DATABASE_URL is set (see vitest.config.ts).
describe.skipIf(!process.env.TEST_DATABASE_URL)("API", () => {
  const run = `t${Date.now()}`;
  let server: Server;
  let base = "";
  let admin = "";
  let viewer = "";
  let customer = "";
  let customerId = "";
  let productId = "";
  let small = "";
  let medium = "";
  const adminIds: string[] = [];

  async function call(method: string, path: string, options: { token?: string; body?: unknown; headers?: Record<string, string> } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(options.token && { Authorization: `Bearer ${options.token}` }),
        ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : undefined };
  }

  const order = (items: unknown[], extra: Record<string, unknown> = {}) => ({
    items,
    customerName: "Test Shopper",
    customerEmail: `${run}@example.com`,
    shippingAddress: { fullName: "Test Shopper", address: "1 Test Street", city: "Lahore", province: "Punjab", phone: "03001234567" },
    paymentMethod: "cod",
    ...extra,
  });
  const stockOf = async (id: string) => (await prisma.productVariant.findUniqueOrThrow({ where: { id } })).stock;

  beforeAll(async () => {
    server = app.listen(0);
    base = `http://localhost:${(server.address() as AddressInfo).port}`;
    const passwordHash = await hash("admin-password", 4);
    for (const role of ["super_admin", "viewer"]) {
      const user = await prisma.adminUser.create({ data: { email: `${role}-${run}@example.com`, passwordHash, name: role, role } });
      adminIds.push(user.id);
    }
    admin = (await call("POST", "/api/auth/login", { body: { email: `super_admin-${run}@example.com`, password: "admin-password" } })).body.token;
    viewer = (await call("POST", "/api/auth/login", { body: { email: `viewer-${run}@example.com`, password: "admin-password" } })).body.token;

    const registered = await call("POST", "/api/customer/register", { body: { email: `Shopper-${run}@Example.com`, password: "long-password", name: "Shopper" } });
    customer = registered.body.token;
    customerId = registered.body.customer.id;

    const product = await call("POST", "/api/admin/products", {
      token: admin,
      body: {
        name: `Test Suit ${run}`, slug: `test-suit-${run}`, price: 4000, status: "published",
        images: [{ url: "/images/a.jpg" }],
        variants: [{ size: "S", color: "Maroon", stock: 1, sku: "" }, { size: "M", color: "Maroon", stock: 10, sku: "" }],
      },
    });
    productId = product.body.id;
    small = product.body.variants.find((v: { size: string }) => v.size === "S").id;
    medium = product.body.variants.find((v: { size: string }) => v.size === "M").id;
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { items: { some: { product: { slug: { contains: run } } } } } });
    await prisma.job.deleteMany({});
    await prisma.product.deleteMany({ where: { slug: { contains: run } } });
    await prisma.customer.deleteMany({ where: { email: { contains: run } } });
    await prisma.promotion.deleteMany({ where: { code: { contains: run.toUpperCase() } } });
    await prisma.expense.deleteMany({ where: { title: { contains: run } } });
    await prisma.activityLog.deleteMany({ where: { adminId: { in: adminIds } } });
    await prisma.adminUser.deleteMany({ where: { id: { in: adminIds } } });
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  describe("access", () => {
    it.each(["orders", "settings/customers", "finance/dashboard", "products", "media"])("refuses a customer token on /api/admin/%s", async (path) => {
      expect((await call("GET", `/api/admin/${path}`, { token: customer })).status).toBe(401);
    });
    it("refuses a customer id signed as an admin token", async () => {
      const forged = jwt.sign({ id: customerId, type: "admin", role: "super_admin" }, process.env.JWT_SECRET!);
      expect((await call("GET", "/api/admin/orders", { token: forged })).status).toBe(401);
    });
    it("has no public way to change products", async () => {
      expect((await call("POST", "/api/products", { body: { name: "x", slug: "x", price: 1 } })).status).toBe(404);
      expect((await call("PUT", `/api/products/${productId}`, { body: { price: 1 } })).status).toBe(404);
      expect((await call("DELETE", `/api/products/${productId}`)).status).toBe(404);
    });
    it("lets viewers read but not write", async () => {
      expect((await call("GET", "/api/admin/orders", { token: viewer })).status).toBe(200);
      expect((await call("PUT", `/api/admin/products/${productId}`, { token: viewer, body: { price: 1 } })).status).toBe(403);
    });
    it("cuts off a disabled admin at once", async () => {
      await prisma.adminUser.update({ where: { id: adminIds[1] }, data: { active: false } });
      expect((await call("GET", "/api/admin/orders", { token: viewer })).status).toBe(401);
      await prisma.adminUser.update({ where: { id: adminIds[1] }, data: { active: true } });
    });
    it("opens the webhook surface only with the secret", async () => {
      expect((await call("GET", "/api/webhook/orders/stats")).status).toBe(401);
      expect((await call("GET", "/api/webhook/orders/stats", { headers: { "x-webhook-secret": "test-webhook-secret" } })).status).toBe(200);
      expect((await call("GET", "/api/webhook/finance/expenses", { headers: { "x-webhook-secret": "test-webhook-secret" } })).status).toBe(404);
    });
  });

  describe("bad input", () => {
    it.each(["/api/products?limit=abc", "/api/products?page=-5", "/api/products?category[x]=1", "/api/ai/search?q=a&limit=-1", "/api/products/nope"])(
      "survives %s", async (path) => {
        expect((await call("GET", path)).status).toBeLessThan(500);
        expect((await call("GET", "/api/health")).status).toBe(200);
      });
    it("answers 404 when updating something that does not exist", async () => {
      expect((await call("PUT", "/api/admin/content/navigation/nope", { token: admin, body: { label: "x" } })).status).toBe(404);
    });
    it("refuses script links", async () => {
      expect((await call("POST", "/api/admin/content/navigation", { token: admin, body: { label: "x", href: "javascript:alert(1)", order: 1, location: "header" } })).status).toBe(400);
    });
  });

  describe("products", () => {
    it("hides drafts from shoppers", async () => {
      await call("POST", "/api/admin/products", { token: admin, body: { name: "Draft", slug: `draft-${run}`, price: 1, status: "draft" } });
      expect((await call("GET", `/api/products/draft-${run}`)).status).toBe(404);
      const list = await call("GET", "/api/products?status=draft&limit=100");
      expect(list.body.products.some((p: { slug: string }) => p.slug === `draft-${run}`)).toBe(false);
      expect((await call("GET", `/api/admin/products/draft-${run}`, { token: admin })).status).toBe(200);
    });
    it("saves image and variant edits and keeps variant ids", async () => {
      const slug = `edit-${run}`;
      const made = (await call("POST", "/api/admin/products", { token: admin, body: { name: "Edit", slug, price: 5, variants: [{ size: "S", stock: 1 }, { size: "M", stock: 1 }] } })).body;
      const keep = made.variants[0];
      const saved = await call("PUT", `/api/admin/products/${made.id}`, {
        token: admin, body: { images: [{ url: "/images/b.jpg" }], variants: [{ ...keep, stock: 7 }, { size: "XL", stock: 3 }] },
      });
      expect(saved.status).toBe(200);
      expect(saved.body.images).toHaveLength(1);
      expect(saved.body.variants).toHaveLength(2);
      expect(saved.body.variants.find((v: { id: string }) => v.id === keep.id).stock).toBe(7);
    });
    it("finds products by several words in any case", async () => {
      expect((await call("GET", `/api/ai/search?q=${encodeURIComponent(`SUIT ${run} maroon under 5000`)}`)).body.total).toBe(1);
      expect((await call("GET", `/api/ai/search?q=${encodeURIComponent(`suit ${run} under 3000`)}`)).body.total).toBe(0);
    });
  });

  describe("checkout", () => {
    it("ignores the price sent by the browser and records the customer", async () => {
      const before = await stockOf(medium);
      const res = await call("POST", "/api/checkout", { token: customer, body: order([{ productId, variantId: medium, quantity: 2, price: 1, name: "cheap" }]) });
      expect(res.status).toBe(201);
      expect(Number(res.body.order.subtotal)).toBe(8000);
      expect(res.body.order.items[0].name).toBe(`Test Suit ${run}`);
      expect(await stockOf(medium)).toBe(before - 2);
      const mine = await call("GET", "/api/checkout/my-orders", { token: customer });
      expect(mine.body).toHaveLength(1);
    });
    it("sells the last piece only once", async () => {
      const attempts = await Promise.all(Array.from({ length: 5 }, () => call("POST", "/api/checkout", { body: order([{ productId, size: "S", color: "Maroon", quantity: 1 }]) })));
      expect(attempts.map((a) => a.status).sort()).toEqual([201, 409, 409, 409, 409]);
      expect(await stockOf(small)).toBe(0);
    });
    it("returns stock on cancellation and takes it again on reopening", async () => {
      const placed = (await call("POST", "/api/checkout", { body: order([{ productId, variantId: medium, quantity: 1 }]) })).body.order;
      const taken = await stockOf(medium);
      const status = (value: string) => call("PUT", `/api/admin/orders/${placed.id}/status`, { token: admin, body: { status: value } });
      await status("cancelled");
      await status("cancelled");
      expect(await stockOf(medium)).toBe(taken + 1);
      await status("confirmed");
      expect(await stockOf(medium)).toBe(taken);
      expect((await status("delivered")).body.paymentStatus).toBe("paid");
    });
    it("asks for a size when none was picked", async () => {
      expect((await call("POST", "/api/checkout", { body: order([{ productId, quantity: 1 }]) })).status).toBe(400);
    });
    it("needs an advance for custom sizes", async () => {
      const items = [{ productId, customSize: "Bust 36", quantity: 1 }];
      expect((await call("POST", "/api/checkout", { body: order(items) })).status).toBe(400);
      const res = await call("POST", "/api/checkout", { body: order(items, { paymentMethod: "jazzcash" }) });
      expect(res.status).toBe(201);
      expect(res.body.payment.amount).toBe(2000);
      expect(res.body.order.items[0].customSize).toBe("Bust 36");
    });
    it("respects a promo limit when many shoppers use it together", async () => {
      const code = `P${run.toUpperCase()}`;
      const made = await call("POST", "/api/admin/content/promotions", { token: admin, body: { code, type: "percentage", value: 10, maxUses: 1, minOrder: "", expiresAt: "2999-12-31" } });
      expect(made.status).toBe(201);
      const items = [{ productId, customSize: "x", quantity: 1 }];
      const attempts = await Promise.all(Array.from({ length: 4 }, () => call("POST", "/api/checkout", { body: order(items, { paymentMethod: "jazzcash", promoCode: code.toLowerCase() }) })));
      expect(attempts.filter((a) => a.status === 201)).toHaveLength(1);
      expect((await prisma.promotion.findUniqueOrThrow({ where: { code } })).usedCount).toBe(1);
    });
    it("lists unpaid wallet orders and confirms them when paid", async () => {
      const pending = await call("GET", "/api/admin/orders/pending-payments", { token: admin });
      expect(pending.status).toBe(200);
      const paid = await call("PUT", `/api/admin/orders/${pending.body.at(-1).id}/payment`, { token: admin, body: { paymentStatus: "paid" } });
      expect(paid.body).toMatchObject({ paymentStatus: "paid", status: "confirmed" });
    });
    it("stops an automation from cancelling a paid order", async () => {
      const paid = await prisma.order.findFirstOrThrow({ where: { customerEmail: `${run}@example.com`, paymentStatus: "paid" } });
      const res = await call("PUT", `/api/webhook/orders/${paid.id}/status`, { headers: { "x-webhook-secret": "test-webhook-secret" }, body: { status: "cancelled" } });
      expect(res.status).toBe(409);
    });
    it("archives a sold product instead of deleting it", async () => {
      expect((await call("DELETE", `/api/admin/products/${productId}`, { token: admin })).body).toEqual({ archived: true });
    });
  });

  it("refuses null characters and negative delivery prices", async () => {
    expect((await call("GET", "/api/products/%00")).status).toBe(400);
    for (const price of [-5, "abc", null]) {
      const res = await call("POST", "/api/admin/content/shipping-methods", { token: admin, body: { name: "x", price } });
      expect(res.status).toBe(400);
    }
  });

  describe("shop services", () => {
    it("refuses an order when the total differs from what the shopper saw", async () => {
      await prisma.product.update({ where: { id: productId }, data: { status: "published" } });
      const res = await call("POST", "/api/checkout", { body: order([{ productId, variantId: medium, quantity: 1 }], { expectedTotal: 1 }) });
      expect(res.status).toBe(409);
    });
    it("tracks an order only with the right email", async () => {
      const placed = await prisma.order.findFirstOrThrow({ where: { customerEmail: `${run}@example.com` } });
      const track = (email: string) => call("POST", "/api/checkout/track", { body: { orderNumber: placed.orderNumber.toLowerCase(), email } });
      expect((await track(placed.customerEmail)).status).toBe(200);
      expect((await track("other@example.com")).status).toBe(404);
    });
    it("collects newsletter addresses once", async () => {
      for (let i = 0; i < 2; i++) expect((await call("POST", "/api/engagement/newsletter", { body: { email: `News-${run}@example.com` } })).status).toBe(201);
      const list = await call("GET", "/api/admin/settings/subscribers?limit=1000", { token: admin });
      expect(list.body.subscribers.filter((s: { email: string }) => s.email === `news-${run}@example.com`)).toHaveLength(1);
      await prisma.newsletterSubscriber.deleteMany({ where: { email: { contains: run } } });
    });
  });

  describe("reports", () => {
    it("multiplies price by quantity in top products", async () => {
      const top = await call("GET", "/api/admin/analytics/top-products", { token: admin });
      const mine = top.body.find((p: { productId: string }) => p.productId === productId);
      expect(mine.totalRevenue).toBe(4000 * mine.totalQuantity);
    });
    it("keeps every expense category the form offers", async () => {
      for (const category of ["salary", "platform", "marketing"]) {
        const res = await call("POST", "/api/admin/finance/expenses", { token: admin, body: { title: `${category} ${run}`, amount: 10, category, date: "2026-12-01" } });
        expect(res.body.category).toBe(category);
      }
    });
    it("agrees on revenue across pages", async () => {
      const [stats, overview, finance] = await Promise.all(
        ["orders/stats", "analytics/overview", "finance/breakthrough"].map((path) => call("GET", `/api/admin/${path}`, { token: admin })));
      expect(overview.body.totalRevenue).toBe(stats.body.totalRevenue);
      expect(finance.body.cumulative.revenue).toBe(stats.body.totalRevenue);
      expect(finance.body.monthlyData.at(-1).revenue).toBeGreaterThan(0);
    });
  });

  describe("content", () => {
    it("reorders sections that swap places", async () => {
      const sections = (await call("GET", "/api/admin/content/sections/homepage", { token: admin })).body as { id: string; order: number }[];
      expect(sections.length).toBeGreaterThan(1);
      const swapped = sections.map((s, i) => ({ id: s.id, order: sections[sections.length - 1 - i].order }));
      expect((await call("PUT", "/api/admin/content/sections/homepage/reorder", { token: admin, body: { order: swapped } })).status).toBe(200);
      expect((await call("PUT", "/api/admin/content/sections/homepage/reorder", { token: admin, body: { order: sections } })).status).toBe(200);
    });
    it("adds a homepage section hidden and deletes it", async () => {
      const made = await call("POST", "/api/admin/content/sections/homepage", { token: admin, body: { type: "text_block" } });
      expect(made.body.visible).toBe(false);
      expect((await call("POST", "/api/admin/content/sections/homepage", { token: admin, body: { type: "nonsense" } })).status).toBe(400);
      expect((await call("DELETE", `/api/admin/content/sections/${made.body.id}`, { token: admin })).status).toBeLessThan(300);
    });
    it("keeps products when their category and designer are deleted", async () => {
      const category = await call("POST", "/api/admin/content/categories", { token: admin, body: { name: run, slug: `c-${run}` } });
      const designer = await call("POST", "/api/admin/content/designers", { token: admin, body: { name: run, slug: `d-${run}`, graduationYear: 2026 } });
      const made = await call("POST", "/api/admin/products", { token: admin, body: { name: "Linked", slug: `linked-${run}`, price: 5, categoryId: category.body.id, designerId: designer.body.id } });
      expect(made.status).toBe(201);
      expect((await call("DELETE", `/api/admin/content/categories/${category.body.id}`, { token: admin })).status).toBe(204);
      expect((await call("DELETE", `/api/admin/content/designers/${designer.body.id}`, { token: admin })).status).toBe(204);
      expect((await call("GET", `/api/admin/products/${made.body.id}`, { token: admin })).body).toMatchObject({ categoryId: null, designerId: null });
    });
    it("shows a standard text until a page is written", async () => {
      expect((await call("GET", "/api/content/pages/privacy")).body.content.length).toBeGreaterThan(100);
      expect((await call("GET", "/api/content/pages/constructor")).status).toBe(404);
    });
    it("does not publish promo codes or payment accounts", async () => {
      expect((await call("GET", "/api/content/promotions")).status).toBe(404);
      const methods = await call("GET", "/api/content/payment-methods");
      expect(Object.keys(methods.body[0]).sort()).toEqual(["icon", "label", "method"]);
    });
  });

  describe("accounts", () => {
    it("signs in whatever the capitals in the email", async () => {
      expect((await call("POST", "/api/customer/login", { body: { email: `SHOPPER-${run}@example.com`, password: "long-password" } })).status).toBe(200);
    });
    it("lets a reset link be used once", async () => {
      const account = await prisma.customer.findUniqueOrThrow({ where: { id: customerId } });
      const token = jwt.sign({ id: customerId, type: "password-reset" }, `${process.env.JWT_SECRET}:${account.passwordHash}`, { expiresIn: "1h" });
      const reset = () => call("POST", "/api/customer/reset-password", { body: { token, password: "another-password" } });
      expect((await reset()).status).toBe(200);
      expect((await reset()).status).toBe(400);
      expect((await call("GET", "/api/customer/me", { token: customer })).status).toBe(401);
      expect((await call("POST", "/api/customer/reset-password", { body: { token: customer, password: "another-password" } })).status).toBe(400);
    });
    it("changes an admin password only with the current one", async () => {
      const old = viewer;
      const change = (currentPassword: string) => call("PUT", "/api/auth/password", { token: old, body: { currentPassword, newPassword: "a-new-password" } });
      expect((await change("wrong")).status).toBe(400);
      const changed = await change("admin-password");
      expect(changed.status).toBe(200);
      viewer = changed.body.token;
      // Whoever knew the old password is signed out, the person who changed it is not.
      expect((await call("GET", "/api/admin/orders", { token: old })).status).toBe(401);
      expect((await call("GET", "/api/admin/orders", { token: viewer })).status).toBe(200);
    });
    it("records admin changes", async () => {
      expect(await prisma.activityLog.count({ where: { adminId: adminIds[0] } })).toBeGreaterThan(3);
    });
    it("saves contact messages", async () => {
      const res = await call("POST", "/api/engagement/contact", { body: { name: run, email: "a@example.com", message: "Hello, is this in stock?" } });
      expect(res.status).toBe(201);
      expect((await prisma.notification.deleteMany({ where: { title: `Message from ${run}` } })).count).toBe(1);
    });
  });

  describe("wildcards", () => {
    it("does not accept % or _ in place of a promo code or an email address", async () => {
      const code = `W${run.toUpperCase()}`;
      await prisma.promotion.create({ data: { code, type: "percentage", value: 50 } });
      for (const guess of ["%", "W%", code.replace(/.$/, "_")]) {
        expect((await call("POST", "/api/checkout/validate-promo", { body: { code: guess, subtotal: 9000 } })).status).toBe(400);
        expect((await call("GET", `/api/content/promotions/${encodeURIComponent(guess)}`)).status).toBe(404);
      }
      expect((await call("POST", "/api/checkout/validate-promo", { body: { code: code.toLowerCase(), subtotal: 9000 } })).status).toBe(200);
      const placed = await prisma.order.findFirstOrThrow({ where: { customerEmail: `${run}@example.com` } });
      const track = await call("POST", "/api/checkout/track", { body: { orderNumber: placed.orderNumber, email: `${"_".repeat(run.length)}@example.com` } });
      expect(track.status).toBe(404);
    });
    it("searches for these signs as they are", async () => {
      expect((await call("GET", "/api/admin/orders?search=%25", { token: admin })).body.total).toBe(0);
      expect((await call("GET", `/api/admin/orders?search=${run}%40EXAMPLE`, { token: admin })).body.total).toBeGreaterThan(0);
    });
  });

  describe("repeats and old pages", () => {
    const sell = async (stock: number, extra: Record<string, unknown> = {}) => {
      const slug = `r-${Math.random().toString(36).slice(2)}-${run}`;
      return (await call("POST", "/api/admin/products", { token: admin, body: { name: slug, slug, price: 1000, status: "published", variants: [{ size: "S", stock }], ...extra } })).body;
    };
    it("saves one order when the same checkout arrives several times", async () => {
      const product = await sell(10);
      const body = order([{ productId: product.id, variantId: product.variants[0].id, quantity: 1 }], { checkoutId: crypto.randomUUID() });
      const together = await Promise.all(Array.from({ length: 4 }, () => call("POST", "/api/checkout", { body })));
      const later = await call("POST", "/api/checkout", { body });
      const numbers = new Set([...together, later].map((r) => r.body.order?.orderNumber));
      expect([...together, later].every((r) => r.status < 300)).toBe(true);
      expect(numbers.size).toBe(1);
      expect(await stockOf(product.variants[0].id)).toBe(9);
      // Someone else cannot read the order with its number.
      expect((await call("POST", "/api/checkout", { body: { ...body, customerEmail: `other-${run}@example.com` } })).status).toBe(409);
    });
    it("does not bring back sold pieces when an old page is saved", async () => {
      const product = await sell(10);
      const [variant] = product.variants;
      await call("POST", "/api/checkout", { body: order([{ productId: product.id, variantId: variant.id, quantity: 3 }]) });
      await call("PUT", `/api/admin/products/${product.id}`, { token: admin, body: { name: "New name", variants: [{ ...variant, stockWas: 10 }] } });
      expect(await stockOf(variant.id)).toBe(7);
      await call("PUT", "/api/admin/inventory/bulk", { token: admin, body: { updates: [{ variantId: variant.id, stock: 15, was: 10 }] } });
      expect(await stockOf(variant.id)).toBe(12);
      await call("PUT", "/api/admin/inventory/bulk", { token: admin, body: { updates: [{ variantId: variant.id, stock: 0, was: 40 }] } });
      expect(await stockOf(variant.id)).toBe(0);
    });
    it("gives a promo use back when the order is cancelled", async () => {
      const code = `C${run.toUpperCase()}`;
      await prisma.promotion.create({ data: { code, type: "fixed", value: 100, maxUses: 1 } });
      const product = await sell(5);
      const placed = (await call("POST", "/api/checkout", { body: order([{ productId: product.id, variantId: product.variants[0].id, quantity: 1 }], { promoCode: code }) })).body.order;
      expect(placed.promoCode).toBe(code);
      expect(placed.idempotencyKey).toBeUndefined();
      const used = async () => (await prisma.promotion.findUniqueOrThrow({ where: { code } })).usedCount;
      expect(await used()).toBe(1);
      for (let i = 0; i < 2; i++) await call("PUT", `/api/admin/orders/${placed.id}/status`, { token: admin, body: { status: "cancelled" } });
      expect(await used()).toBe(0);
    });
    it("counts the same cost from an automation once", async () => {
      const send = (amount: number) => call("POST", "/api/webhook/finance/webhook/expense", { headers: { "x-webhook-secret": "test-webhook-secret" }, body: { title: `Ads ${run}`, amount, category: "advertising", externalId: `meta-${run}` } });
      await send(500);
      expect((await send(700)).status).toBe(201);
      const saved = await prisma.expense.findMany({ where: { externalId: `meta-${run}` } });
      expect(saved.map((e) => Number(e.amount))).toEqual([700]);
    });
  });

  describe("product facts, bag and addresses", () => {
    it("saves facts, matches and measurements, and finds a product by its fabric", async () => {
      const save = (slug: string, body: object) => call("POST", "/api/admin/products", { token: admin, body: { name: slug, slug: `${slug}-${run}`, price: 10, status: "published", variants: [{ size: "S", stock: 1 }], ...body } });
      const skirt = (await save("skirt", {})).body;
      const made = await save("shirt", { details: { Fabric: `Khadi${run}`, Fit: "" }, matches: [skirt.id, "gone"], madeToMeasure: true, garmentTable: [["Size", "Waist"], ["S", "28"]] });
      expect(made.status).toBe(201);
      const shown = (await call("GET", `/api/products/shirt-${run}`)).body;
      expect(shown).toMatchObject({ details: [{ name: "Fabric", value: `Khadi${run}` }], matches: [{ match: { slug: `skirt-${run}` } }], madeToMeasure: true, garmentTable: [["Size", "Waist"], ["S", "28"]] });
      expect(shown.searchText).toBeUndefined();
      expect((await call("GET", `/api/ai/search?q=khadi${run}`)).body.total).toBe(1);
      // A change that does not mention the facts keeps them.
      await call("PUT", `/api/admin/products/${made.body.id}`, { token: admin, body: { price: 20 } });
      const after = (await call("GET", `/api/products/shirt-${run}`)).body;
      expect(after).toMatchObject({ price: "20", details: [{ name: "Fabric" }], garmentTable: [["Size", "Waist"], ["S", "28"]] });
      expect((await save("bad", { details: { Nonsense: "x" } })).status).toBe(400);
    });
    it("keeps the bag with today's price", async () => {
      const { token } = (await call("POST", "/api/customer/register", { body: { email: `bag-${run}@example.com`, password: "long-password", name: "Bag" } })).body;
      const item = { productId, variantId: medium, quantity: 2, size: "M", name: "old name", price: 1, slug: "x", image: "" };
      expect((await call("POST", "/api/cart/sync", { token, body: { items: [item, { ...item, productId: "gone" }] } })).status).toBe(200);
      const bag = (await call("GET", "/api/cart", { token })).body;
      expect(bag).toHaveLength(1);
      expect(bag[0]).toMatchObject({ productId, variantId: medium, quantity: 2, price: 4000, name: `Test Suit ${run}` });
      const address = (street: string) => ({ fullName: "S", address: street, city: "Lahore", province: "Punjab", phone: "0300" });
      await call("PUT", "/api/customer/me", { token, body: { addresses: [address("1 St"), address("2 St")] } });
      await call("PUT", "/api/customer/me", { token, body: { addresses: [address("3 St"), address("1 St")] } });
      expect((await call("GET", "/api/customer/me", { token })).body.addresses.map((a: { address: string }) => a.address)).toEqual(["3 St", "1 St"]);
    });
    it("shows a change at once although answers are remembered", async () => {
      const path = `/api/products/test-suit-${run}`;
      await call("GET", path);
      await call("PUT", `/api/admin/products/${productId}`, { token: admin, body: { price: 4100 } });
      expect((await call("GET", path)).body.price).toBe("4100");
      await call("PUT", `/api/admin/products/${productId}`, { token: admin, body: { price: 4000 } });
    });
  });

  describe("roles and limits", () => {
    it("keeps finance, customers and payment accounts from an editor", async () => {
      const editor = await prisma.adminUser.create({ data: { email: `editor-${run}@example.com`, passwordHash: await hash("editor-password", 4), name: "E", role: "editor" } });
      adminIds.push(editor.id);
      const { token } = (await call("POST", "/api/auth/login", { body: { email: editor.email, password: "editor-password" } })).body;
      for (const path of ["finance/dashboard", "settings/customers", "settings/subscribers", "settings/activity-log"]) expect((await call("GET", `/api/admin/${path}`, { token })).status).toBe(403);
      expect((await call("GET", "/api/admin/orders", { token })).status).toBe(200);
      const [method] = (await call("GET", "/api/admin/content/payment-methods", { token })).body;
      expect((await call("PUT", `/api/admin/content/payment-methods/${method.id}`, { token, body: { config: { accountNumber: "1" } } })).status).toBe(403);
      expect((await call("POST", "/api/admin/content/promotions", { token, body: { code: `E${run}`, type: "percentage", value: 100 } })).status).toBe(403);
      expect((await call("PUT", "/api/admin/content/settings/contact", { token, body: { value: {} } })).status).toBe(403);
      // Pages and pictures are an editor's work.
      const made = await call("POST", "/api/admin/content/collections", { token, body: { name: run, slug: `e-${run}` } });
      expect(made.status).toBe(201);
      expect((await call("DELETE", `/api/admin/content/collections/${made.body.id}`, { token })).status).toBe(204);
      expect((await call("PUT", "/api/admin/content/settings/content_version", { token: admin, body: { value: 0 } })).status).toBe(400);
    });
    it("stops guessing the password of one account, and counts in the database", async () => {
      process.env.RATE_LIMIT_DISABLED = "";
      try {
        const guess = () => call("POST", "/api/customer/login", { body: { email: `Guess-${run}@example.com`, password: "wrong" } });
        const codes = [];
        for (let i = 0; i < 17; i++) codes.push((await guess()).status);
        expect(codes.slice(0, 15).every((c) => c === 401)).toBe(true);
        expect(codes.slice(15)).toEqual([429, 429]);
        expect(await prisma.rateLimitHit.count()).toBeGreaterThan(1);
      } finally {
        process.env.RATE_LIMIT_DISABLED = "1";
        await prisma.rateLimitHit.deleteMany({});
      }
    });
    it("gives every answer a number, and never lets private ones be stored", async () => {
      const res = await fetch(`${base}/api/customer/me`);
      expect(res.headers.get("x-request-id")).toMatch(/^[\w-]{8,}$/);
      expect(res.headers.get("cache-control")).toBe("no-store");
    });
  });

  describe("background jobs", () => {
    it("keeps an email that could not be sent and tries it again later", async () => {
      await prisma.job.deleteMany({});
      await saveJobs([emailJob({ to: `${run}@example.com`, subject: "x", html: "x" }), emailJob({ to: "late@example.com", subject: `Late ${run}`, html: "x" }, new Date(0))]);
      // Two copies of the API working at the same time never take the same job.
      const taken = await Promise.all([runDueJobs(), runDueJobs()]);
      expect(taken[0] + taken[1]).toBe(2);
      const jobs = await prisma.job.findMany({ orderBy: { failedAt: "asc" } });
      expect(jobs.map((j) => [j.attempts, !!j.failedAt])).toEqual([[1, true], [1, false]]);
      expect(jobs[1].runAt.getTime()).toBeGreaterThan(Date.now() + 30_000);
      expect(await runDueJobs()).toBe(0);
      expect((await prisma.notification.deleteMany({ where: { message: { contains: `Late ${run}` } } })).count).toBe(1);
      await cleanUp(Date.now() + 40 * 24 * 3_600_000);
      expect(await prisma.job.count()).toBe(1);
      await prisma.job.deleteMany({});
    });
  });
});
