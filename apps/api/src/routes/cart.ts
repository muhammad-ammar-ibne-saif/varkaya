import { Router } from "express";
import { prisma } from "@varkaya/database";
import { CustomerRequest, customerAuthMiddleware } from "./customer-auth";

export const cartRouter = Router();

cartRouter.use(customerAuthMiddleware);

cartRouter.get("/", async (req: CustomerRequest, res) => {
  const cart = await prisma.cart.findUnique({
    where: { customerId: req.customerId! },
  });
  res.json(cart?.items ?? []);
});

cartRouter.post("/sync", async (req: CustomerRequest, res) => {
  const { items } = req.body;
  if (!Array.isArray(items)) {
    res.status(400).json({ error: "items must be an array" });
    return;
  }

  const cart = await prisma.cart.upsert({
    where: { customerId: req.customerId! },
    update: { items, convertedAt: null },
    create: { customerId: req.customerId!, items },
  });

  res.json(cart.items);
});
