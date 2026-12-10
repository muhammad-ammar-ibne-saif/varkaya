import { Router } from "express";
import { prisma } from "@varkaya/database";
import { AuthRequest } from "../middleware/auth";

export const settingsRouter = Router();

settingsRouter.get("/activity-log", async (req, res) => {
  const { page = "1", limit = "50" } = req.query;
  const take = Math.min(Number(limit), 100);
  const skip = (Number(page) - 1) * take;

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { admin: { select: { name: true, email: true } } },
    }),
    prisma.activityLog.count(),
  ]);

  res.json({ logs, total });
});

settingsRouter.get("/admins", async (_req, res) => {
  const admins = await prisma.adminUser.findMany({
    select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true },
    orderBy: { createdAt: "asc" },
  });
  res.json(admins);
});

settingsRouter.put("/admins/:id/role", async (req: AuthRequest, res) => {
  if (req.adminRole !== "super_admin") {
    res.status(403).json({ error: "Only super admins can change roles" });
    return;
  }
  const admin = await prisma.adminUser.update({
    where: { id: req.params.id as string },
    data: { role: req.body.role },
  });
  res.json({ id: admin.id, role: admin.role });
});

settingsRouter.get("/customers", async (req, res) => {
  const { page = "1", limit = "20", search } = req.query;
  const take = Math.min(Number(limit), 100);
  const skip = (Number(page) - 1) * take;

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { name: { contains: String(search), mode: "insensitive" } },
      { email: { contains: String(search), mode: "insensitive" } },
    ];
  }

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: { id: true, name: true, email: true, phone: true, createdAt: true },
    }),
    prisma.customer.count({ where }),
  ]);

  res.json({ customers, total, page: Number(page), pages: Math.ceil(total / take) });
});
