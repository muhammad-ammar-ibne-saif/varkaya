import { prisma, Prisma } from "@varkaya/database";
import { containsText, createRouter, HttpError, parsePagination, queryString } from "../lib/http";
import { AuthRequest, readRoles } from "../middleware/auth";

export const settingsRouter = createRouter();

// Editors work on products, orders and pages. Lists of customers and what colleagues did are not theirs to read.
settingsRouter.use(["/activity-log", "/customers", "/subscribers"], readRoles("super_admin", "admin", "viewer"));

settingsRouter.get("/activity-log", async (req, res) => {
  const { take, skip } = parsePagination(req.query, 50, 100);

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

const VALID_ROLES = ["super_admin", "admin", "editor", "viewer"];

settingsRouter.put("/admins/:id/role", async (req: AuthRequest, res) => {
  if (req.adminRole !== "super_admin") throw new HttpError(403, "Only super admins can change roles");
  const { role } = req.body ?? {};
  if (!VALID_ROLES.includes(role)) throw new HttpError(400, "Invalid role");
  if (req.params.id === req.adminId && role !== "super_admin") throw new HttpError(400, "You cannot demote yourself");
  const admin = await prisma.adminUser.update({
    where: { id: req.params.id as string },
    data: { role },
  });
  res.json({ id: admin.id, role: admin.role });
});

settingsRouter.get("/customers", async (req, res) => {
  const { page, take, skip } = parsePagination(req.query, 20, 100);
  const search = queryString(req.query.search);
  const where: Prisma.CustomerWhereInput = search
    ? { OR: [{ name: containsText(search) }, { email: containsText(search) }] }
    : {};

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

  res.json({ customers, total, page, pages: Math.ceil(total / take) });
});

settingsRouter.get("/subscribers", async (req, res) => {
  const { take, skip } = parsePagination(req.query, 50, 1000);
  const [subscribers, total] = await Promise.all([
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, skip, take }),
    prisma.newsletterSubscriber.count(),
  ]);
  res.json({ subscribers, total });
});
