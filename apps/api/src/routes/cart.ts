import { z } from "zod";
import { prisma } from "@varkaya/database";
import { createRouter, HttpError } from "../lib/http";
import { CustomerRequest, customerAuthMiddleware } from "../middleware/customer-auth";

/** The bag of a signed-in customer, so that it follows them to another device. */
export const cartRouter = createRouter();

cartRouter.use(customerAuthMiddleware);

/** Names, prices and pictures come from the product, so they are never out of date. */
async function savedItems(customerId: string) {
  const items = await prisma.cartItem.findMany({
    where: { cart: { customerId }, product: { status: "published" } },
    orderBy: { order: "asc" },
    include: { product: { select: { name: true, slug: true, price: true, images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 } } } },
  });
  return items.map(({ productId, variantId, size, color, customSize, quantity, product }) => ({
    productId, variantId, size, color, customSize, quantity,
    name: product.name, slug: product.slug, price: Number(product.price), image: product.images[0]?.url ?? "",
  }));
}

cartRouter.get("/", async (req: CustomerRequest, res) => {
  res.json(await savedItems(req.customerId!));
});

const syncSchema = z.object({
  items: z.array(z.object({
    productId: z.string().max(50),
    variantId: z.string().max(50).optional(),
    size: z.string().max(50).optional(),
    color: z.string().max(50).optional(),
    customSize: z.string().max(300).optional(),
    quantity: z.number().int().min(1).max(20),
  })).max(50),
});

cartRouter.post("/sync", async (req: CustomerRequest, res) => {
  const parsed = syncSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Invalid cart data");
  const { items } = parsed.data;
  const customerId = req.customerId!;

  await prisma.$transaction(async (tx) => {
    const cart = await tx.cart.upsert({
      where: { customerId },
      // The date is what a reminder about a forgotten bag goes by.
      update: { updatedAt: new Date(), ...(items.length > 0 && { convertedAt: null }) },
      create: { customerId },
    });
    // The browser may still hold a product or size that has been deleted.
    const [products, variants] = await Promise.all([
      tx.product.findMany({ where: { id: { in: items.map((i) => i.productId) } }, select: { id: true } }),
      tx.productVariant.findMany({ where: { id: { in: items.flatMap((i) => i.variantId ?? []) } }, select: { id: true } }),
    ]);
    const known = new Set([...products, ...variants].map((r) => r.id));
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cartItem.createMany({
      data: items.filter((i) => known.has(i.productId)).map((i, order) => ({
        ...i, order, cartId: cart.id, variantId: i.variantId && known.has(i.variantId) ? i.variantId : null,
      })),
    });
  });
  res.json(await savedItems(customerId));
});
