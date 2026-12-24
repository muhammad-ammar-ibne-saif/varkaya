import { prisma } from "@varkaya/database";
import { compare, hash } from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { DUMMY_HASH, JWT_SECRET } from "../lib/config";
import { createRouter, HttpError } from "../lib/http";
import { AuthRequest, authMiddleware, passwordStamp } from "../middleware/auth";
import { adminAccountLimiter, loginLimiter } from "../middleware/rate-limit";

export const authRouter = createRouter();

const signToken = (admin: { id: string; passwordHash: string }) =>
  jwt.sign({ id: admin.id, type: "admin", pw: passwordStamp(admin.passwordHash) }, JWT_SECRET, { expiresIn: "24h" });

const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(200) });

authRouter.post("/login", loginLimiter, adminAccountLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Enter your email and password");

  const admin = await prisma.adminUser.findUnique({ where: { email: parsed.data.email } });
  const valid = await compare(parsed.data.password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !admin.active || !valid) throw new HttpError(401, "Invalid credentials");

  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

  res.json({
    token: signToken(admin),
    admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
  });
});

authRouter.get("/me", authMiddleware, async (req: AuthRequest, res) => {
  res.json(await prisma.adminUser.findUniqueOrThrow({
    where: { id: req.adminId },
    select: { id: true, name: true, email: true, role: true },
  }));
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(10, "The new password must be at least 10 characters").max(72),
});

authRouter.put("/password", loginLimiter, authMiddleware, async (req: AuthRequest, res) => {
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);

  const admin = await prisma.adminUser.findUniqueOrThrow({ where: { id: req.adminId } });
  if (!(await compare(parsed.data.currentPassword, admin.passwordHash))) throw new HttpError(400, "Your current password is incorrect");
  const updated = await prisma.adminUser.update({ where: { id: admin.id }, data: { passwordHash: await hash(parsed.data.newPassword, 12) } });
  // Every other session ends. This one continues with a new token.
  res.json({ token: signToken(updated) });
});
