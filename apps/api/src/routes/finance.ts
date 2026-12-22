import { prisma, Prisma } from "@varkaya/database";
import {
  breakthroughAnalysis, createExpense, EXPENSE_CATEGORIES, expenseBreakdown, generateReport, monthlyTotals, updateExpense,
} from "../lib/finance";
import { createRouter, HttpError, parsePagination } from "../lib/http";
import { SALE_FILTER } from "../lib/orders";
import { pktMonthRange, pktParts } from "../lib/time";

export const financeRouter = createRouter();

function parseMonth(month: unknown, year: unknown) {
  const m = Number(month);
  const y = Number(year);
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y) || y < 2020 || y > 2100) {
    throw new HttpError(400, "A month (1-12) and a year (2020-2100) are required");
  }
  return { month: m, year: y };
}

financeRouter.get("/dashboard", async (_req, res) => {
  const { month, year } = pktParts();
  const range = pktMonthRange(year, month);
  const [trend, discounts, expensesByCategory, adSpend, report] = await Promise.all([
    monthlyTotals(6),
    prisma.order.aggregate({ where: { createdAt: range, ...SALE_FILTER }, _sum: { discount: true } }),
    expenseBreakdown(range),
    prisma.expense.groupBy({ by: ["platform"], where: { date: range, category: "advertising" }, _sum: { amount: true } }),
    prisma.financeReport.findUnique({ where: { month_year: { month, year } } }),
  ]);
  res.json({
    currentMonth: { ...trend[trend.length - 1], discounts: Number(discounts._sum.discount ?? 0) },
    trend,
    expensesByCategory,
    adSpendByPlatform: adSpend.map((a) => ({ platform: a.platform || "unknown", amount: Number(a._sum.amount ?? 0) })),
    report,
  });
});

financeRouter.get("/expenses", async (req, res) => {
  const { page, take, skip } = parsePagination(req.query, 20, 100);
  const where: Prisma.ExpenseWhereInput = {};
  const category = EXPENSE_CATEGORIES.find((c) => c === req.query.category);
  if (category) where.category = category;
  if (req.query.month && req.query.year) {
    const { month, year } = parseMonth(req.query.month, req.query.year);
    where.date = pktMonthRange(year, month);
  }
  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({ where, orderBy: [{ date: "desc" }, { id: "desc" }], take, skip }),
    prisma.expense.count({ where }),
  ]);
  res.json({ expenses, total, page, pages: Math.ceil(total / take) });
});

financeRouter.post("/expenses", async (req, res) => {
  res.status(201).json(await createExpense(req.body));
});

financeRouter.put("/expenses/:id", async (req, res) => {
  res.json(await updateExpense(req.params.id, req.body));
});

financeRouter.delete("/expenses/:id", async (req, res) => {
  await prisma.expense.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

financeRouter.post("/reports/generate", async (req, res) => {
  const { month, year } = parseMonth(req.body?.month, req.body?.year);
  res.json(await generateReport(year, month));
});

financeRouter.get("/reports", async (_req, res) => {
  res.json(await prisma.financeReport.findMany({ orderBy: [{ year: "desc" }, { month: "desc" }], take: 12 }));
});

financeRouter.get("/breakthrough", async (req, res) => {
  const months = Math.trunc(Number(req.query.months)) || 12;
  res.json(await breakthroughAnalysis(Math.min(Math.max(months, 2), 24)));
});
