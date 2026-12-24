import { prisma } from "@varkaya/database";
import { hash, compare } from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { DUMMY_HASH, JWT_SECRET } from "../lib/config";
import { passwordResetEmail, welcomeEmail } from "../lib/email";
import { createRouter, HttpError } from "../lib/http";
import { emailJob, queue, webhookJob } from "../lib/jobs";
import { passwordStamp } from "../middleware/auth";
import { CustomerRequest, customerAuthMiddleware } from "../middleware/customer-auth";
import { customerAccountLimiter, loginLimiter, passwordResetLimiter, registerLimiter } from "../middleware/rate-limit";

export const customerAuthRouter = createRouter();

const emailField = z.string().trim().toLowerCase().email().max(254);
// bcrypt ignores everything after 72 bytes
const passwordField = z.string().min(8, "Password must be at least 8 characters").max(72);
const publicFields = { id: true, name: true, email: true, phone: true } as const;

const signToken = (customer: { id: string; passwordHash: string }) =>
  jwt.sign({ id: customer.id, type: "customer", pw: passwordStamp(customer.passwordHash) }, JWT_SECRET, { expiresIn: "7d" });

// Addresses are saved in small letters, and emailField makes what was typed the same.
const findByEmail = (email: string) => prisma.customer.findUnique({ where: { email } });

const registerSchema = z.object({
  email: emailField,
  password: passwordField,
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(20).optional(),
});

customerAuthRouter.post("/register", registerLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { email, password, name, phone } = parsed.data;

  if (await findByEmail(email)) throw new HttpError(409, "Email already registered");
  const customer = await prisma.customer.create({ data: { email, passwordHash: await hash(password, 12), name, phone } });

  queue(emailJob(welcomeEmail(customer.email, customer.name)), webhookJob("varkaya-customer-registered", {
    customerId: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    registeredAt: customer.createdAt,
  })).catch((err) => console.error("Welcome messages could not be saved:", err));

  res.status(201).json({
    token: signToken(customer),
    customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone },
  });
});

const loginSchema = z.object({ email: emailField, password: z.string().min(1).max(200) });

customerAuthRouter.post("/login", loginLimiter, customerAccountLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Enter your email and password");

  const customer = await findByEmail(parsed.data.email);
  const valid = await compare(parsed.data.password, customer?.passwordHash ?? DUMMY_HASH);
  if (!customer || !valid) throw new HttpError(401, "Incorrect email or password");

  res.json({
    token: signToken(customer),
    customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone },
  });
});

// The old password hash is part of the signing key, so a link stops working once it has been used.
const resetKey = (passwordHash: string) => `${JWT_SECRET}:${passwordHash}`;

customerAuthRouter.post("/forgot-password", passwordResetLimiter, async (req, res) => {
  const email = emailField.safeParse(req.body?.email);
  if (!email.success) throw new HttpError(400, "Enter a valid email address");

  // The reply is the same either way, so it does not reveal who has an account.
  res.json({ message: "If that email has an account, a reset link is on its way." });

  const customer = await findByEmail(email.data);
  if (!customer) return;
  const token = jwt.sign({ id: customer.id, type: "password-reset" }, resetKey(customer.passwordHash), { expiresIn: "1h" });
  queue(emailJob(passwordResetEmail(customer.email, customer.name, token), new Date(Date.now() + 60 * 60 * 1000)))
    .catch((err) => console.error("The reset email could not be saved:", err));
});

const resetSchema = z.object({ token: z.string().max(2000), password: passwordField });

customerAuthRouter.post("/reset-password", loginLimiter, async (req, res) => {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const expired = new HttpError(400, "This reset link is invalid or has expired. Please request a new one.");

  const claimed = jwt.decode(parsed.data.token) as { id?: unknown } | null;
  const customer = typeof claimed?.id === "string" ? await prisma.customer.findUnique({ where: { id: claimed.id } }) : null;
  if (!customer) throw expired;
  try {
    const payload = jwt.verify(parsed.data.token, resetKey(customer.passwordHash), { algorithms: ["HS256"] }) as { type?: unknown };
    if (payload.type !== "password-reset") throw expired;
  } catch {
    throw expired;
  }

  await prisma.customer.update({ where: { id: customer.id }, data: { passwordHash: await hash(parsed.data.password, 12) } });
  res.json({ success: true });
});

const addresses = {
  orderBy: { order: "asc" },
  select: { fullName: true, address: true, city: true, province: true, postalCode: true, phone: true },
} as const;

customerAuthRouter.get("/me", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  res.json(await prisma.customer.findUniqueOrThrow({
    where: { id: req.customerId },
    select: { ...publicFields, addresses, createdAt: true },
  }));
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  addresses: z.array(z.object({
    fullName: z.string().max(100),
    address: z.string().max(500),
    city: z.string().max(100),
    province: z.string().max(100),
    postalCode: z.string().max(20).nullish(),
    phone: z.string().max(20),
  })).max(10).optional(),
});

customerAuthRouter.put("/me", customerAuthMiddleware, async (req: CustomerRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { addresses: list, ...data } = parsed.data;
  res.json(await prisma.customer.update({
    where: { id: req.customerId },
    data: { ...data, ...(list && { addresses: { deleteMany: {}, create: list.map((address, order) => ({ ...address, order })) } }) },
    select: { ...publicFields, addresses },
  }));
});
