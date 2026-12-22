import { z } from "zod";
import { prisma } from "@varkaya/database";
import { createRouter, HttpError } from "../lib/http";
import { CustomerRequest, customerAuthMiddleware } from "../middleware/customer-auth";

export const cartRouter = createRouter();

cartRouter.use(customerAuthMiddleware);

cartRouter.get("/", async (req: CustomerRequest, res) => {
  const cart = await prisma.cart.findUnique({ where: { customerId: req.customerId! } });
  res.json(cart?.items ?? []);
});

const syncSchema = z.object({
  items: z.array(z.object({
    productId: z.string().max(50),
    variantId: z.string().max(50).optional(),
    name: z.string().max(300),
    slug: z.string().max(300),
    price: z.number().min(0).max(10_000_000),
    image: z.string().max(2048),
    size: z.string().max(50).optional(),
    color: z.string().max(50).optional(),
    quantity: z.number().int().min(1).max(20),
    designer: z.string().max(200).optional(),
    customSize: z.string().max(300).optional(),
    isCustomSize: z.boolean().optional(),
  })).max(50),
});

cartRouter.post("/sync", async (req: CustomerRequest, res) => {
  const parsed = syncSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Invalid cart data");

  const { items } = parsed.data;
  const cart = await prisma.cart.upsert({
    where: { customerId: req.customerId! },
    update: { items, ...(items.length > 0 && { convertedAt: null }) },
    create: { customerId: req.customerId!, items },
  });
  res.json(cart.items);
});
