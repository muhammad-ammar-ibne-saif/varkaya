import { Router, Request, Response, NextFunction } from "express";
import { prisma } from "@varkaya/database";
import { hash, compare } from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { sendWelcomeEmail } from "../lib/email";
import { fireN8nWebhook } from "../lib/n8n";

const JWT_SECRET = process.env.JWT_SECRET || "change-me-in-production";

export const customerAuthRouter = Router();

export interface CustomerRequest extends Request {
  customerId?: string;
}

export function customerAuthMiddleware(req: CustomerRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { id: string; type: string };
    if (payload.type !== "customer") {
      res.status(401).json({ error: "Invalid token type" });
      return;
    }
    req.customerId = payload.id;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  phone: z.string().optional(),
});

customerAuthRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  const { email, password, name, phone } = parsed.data;

  const existing = await prisma.customer.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const passwordHash = await hash(password, 12);
  const customer = await prisma.customer.create({
    data: { email, passwordHash, name, phone },
  });

  const token = jwt.sign({ id: customer.id, type: "customer" }, JWT_SECRET, { expiresIn: "7d" });

  sendWelcomeEmail(customer.email, customer.name).catch((err) => console.error("Failed to send welcome email:", err));

  fireN8nWebhook("varkaya-customer-registered", {
    customerId: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    registeredAt: customer.createdAt,
  }).catch(() => {});

  res.status(201).json({
    token,
    customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone },
  });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

customerAuthRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { email, password } = parsed.data;
  const customer = await prisma.customer.findUnique({ where: { email } });
  if (!customer) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await compare(password, customer.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = jwt.sign({ id: customer.id, type: "customer" }, JWT_SECRET, { expiresIn: "7d" });

  res.json({
    token,
    customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone },
  });
});

customerAuthRouter.get("/me", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const customer = await prisma.customer.findUnique({
    where: { id: req.customerId },
    select: { id: true, name: true, email: true, phone: true, addresses: true, createdAt: true },
  });
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  res.json(customer);
});

customerAuthRouter.put("/me", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const { name, phone, addresses } = req.body;
  const customer = await prisma.customer.update({
    where: { id: req.customerId },
    data: { ...(name && { name }), ...(phone !== undefined && { phone }), ...(addresses !== undefined && { addresses }) },
    select: { id: true, name: true, email: true, phone: true, addresses: true },
  });
  res.json(customer);
});
