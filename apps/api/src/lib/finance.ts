import { z } from "zod";
import { prisma, Prisma } from "@varkaya/database";
import { HttpError } from "./http";
import { SALE_FILTER } from "./orders";
import { pktMonthRange, pktParts } from "./time";

export const EXPENSE_CATEGORIES = ["advertising", "inventory", "shipping", "platform", "salary", "operations", "marketing", "other"] as const;

const expenseSchema = z.object({
  title: z.string().trim().min(1, "A title is required").max(200),
  amount: z.coerce.number().finite().positive("Amount must be more than 0").max(100_000_000),
  category: z.enum(EXPENSE_CATEGORIES, { error: "Unknown expense category" }),
  platform: z.string().trim().max(100).nullish().transform((v) => v || null),
  description: z.string().trim().max(1000).nullish().transform((v) => v || null),
  date: z.coerce.date({ error: "Invalid date" }),
  recurring: z.boolean(),
  /** For automations: the same cost sent twice is saved once, and a corrected amount replaces the old one. */
  externalId: z.string().trim().min(1).max(200),
});

const period = (date: Date) => ({ periodMonth: pktParts(date).month, periodYear: pktParts(date).year });

export async function createExpense(body: unknown) {
  const parsed = expenseSchema.partial({ category: true, date: true, recurring: true, externalId: true }).safeParse(body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const date = parsed.data.date ?? new Date();
  const data = { ...parsed.data, category: parsed.data.category ?? "other", date, ...period(date) };
  if (!data.externalId) return prisma.expense.create({ data });
  return prisma.expense.upsert({ where: { externalId: data.externalId }, update: data, create: data });
}

export async function updateExpense(id: string, body: unknown) {
  const parsed = expenseSchema.omit({ externalId: true }).partial().safeParse(body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  if (Object.keys(parsed.data).length === 0) throw new HttpError(400, "Nothing to update");
  return prisma.expense.update({ where: { id }, data: { ...parsed.data, ...(parsed.data.date && period(parsed.data.date)) } });
}

export interface MonthTotals { month: number; year: number; revenue: number; expenses: number; orders: number; profit: number }

/** The last `count` months, oldest first, in two queries no matter how many months are asked for. */
export async function monthlyTotals(count: number): Promise<MonthTotals[]> {
  const now = pktParts();
  const from = pktMonthRange(now.year, now.month - count + 1).gte;
  const until = pktMonthRange(now.year, now.month).lt;

  const [sales, costs] = await Promise.all([
    prisma.$queryRaw<{ key: string; total: number; orders: number }[]>`
      SELECT to_char("createdAt" + interval '5 hours', 'YYYY-MM') AS key, SUM("total")::float8 AS total, COUNT(*)::int AS orders
      FROM "orders" WHERE "createdAt" >= ${from} AND "createdAt" < ${until} AND "status" <> 'cancelled' GROUP BY 1`,
    prisma.$queryRaw<{ key: string; total: number }[]>`
      SELECT to_char("date" + interval '5 hours', 'YYYY-MM') AS key, SUM("amount")::float8 AS total
      FROM "expenses" WHERE "date" >= ${from} AND "date" < ${until} GROUP BY 1`,
  ]);

  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(now.year, now.month - count + i, 1));
    const key = d.toISOString().slice(0, 7);
    const sale = sales.find((s) => s.key === key);
    const revenue = sale?.total ?? 0;
    const expenses = costs.find((c) => c.key === key)?.total ?? 0;
    return { month: d.getUTCMonth() + 1, year: d.getUTCFullYear(), revenue, expenses, orders: sale?.orders ?? 0, profit: revenue - expenses };
  });
}

export async function expenseBreakdown(date: Prisma.DateTimeFilter) {
  const rows = await prisma.expense.groupBy({ by: ["category"], where: { date }, _sum: { amount: true }, _count: true });
  return rows.map((r) => ({ category: r.category, amount: Number(r._sum.amount ?? 0), count: r._count }));
}

export async function generateReport(year: number, month: number) {
  const range = pktMonthRange(year, month);
  const [orders, categories] = await Promise.all([
    prisma.order.aggregate({ where: { createdAt: range, ...SALE_FILTER }, _sum: { total: true, discount: true, shippingCost: true }, _count: true }),
    expenseBreakdown(range),
  ]);
  const totalRevenue = Number(orders._sum.total ?? 0);
  const totalExpense = categories.reduce((sum, c) => sum + c.amount, 0);
  const data = {
    totalRevenue,
    totalExpense,
    totalOrders: orders._count,
    adSpend: categories.find((c) => c.category === "advertising")?.amount ?? 0,
    profit: totalRevenue - totalExpense,
    breakdown: {
      discounts: Number(orders._sum.discount ?? 0),
      shipping: Number(orders._sum.shippingCost ?? 0),
      categories: categories.map(({ category, amount }) => ({ category, amount })),
    },
  };
  return prisma.financeReport.upsert({ where: { month_year: { month, year } }, update: data, create: { month, year, ...data } });
}

/** Called on the 1st to close the month that just ended. */
export async function generatePreviousMonthReport() {
  const now = pktParts();
  const [year, month] = now.month === 1 ? [now.year - 1, 12] : [now.year, now.month - 1];
  return { report: await generateReport(year, month), message: `Report generated for ${month}/${year}` };
}

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;
const growth = (now: number, before: number) => (before > 0 ? round(((now - before) / before) * 100, 1) : 0);

export async function breakthroughAnalysis(months: number) {
  const now = pktParts();
  const [totals, revenueAll, expensesAll, orders, adSpend] = await Promise.all([
    monthlyTotals(months),
    prisma.order.aggregate({ _sum: { total: true }, where: SALE_FILTER }),
    prisma.expense.aggregate({ _sum: { amount: true } }),
    prisma.order.count({ where: SALE_FILTER }),
    prisma.expense.aggregate({ where: { date: pktMonthRange(now.year, now.month), category: "advertising" }, _sum: { amount: true } }),
  ]);

  const revenue = Number(revenueAll._sum.total ?? 0);
  const expenses = Number(expensesAll._sum.amount ?? 0);
  const profit = revenue - expenses;
  const currentAdSpend = Number(adSpend._sum.amount ?? 0);

  let cumRevenue = 0;
  let cumExpenses = 0;
  const monthlyData = totals.map((m) => {
    cumRevenue += m.revenue;
    cumExpenses += m.expenses;
    return { ...m, cumRevenue, cumExpenses, cumProfit: cumRevenue - cumExpenses };
  });

  // Months before the shop had any activity would drag the average down.
  const firstActive = totals.findIndex((m) => m.revenue > 0 || m.expenses > 0);
  const active = firstActive === -1 ? [] : totals.slice(firstActive);
  const avgMonthlyProfit = active.length ? active.reduce((sum, m) => sum + m.profit, 0) / active.length : 0;
  const reached = profit >= 0;

  const current = totals[totals.length - 1];
  const previous = totals[totals.length - 2];
  return {
    cumulative: { revenue, expenses, profit, orders },
    // null means break-even is not in sight at the current average
    breakEven: { reached, monthsToBreakEven: reached ? 0 : avgMonthlyProfit > 0 ? Math.ceil(-profit / avgMonthlyProfit) : null, avgMonthlyProfit },
    growth: { revenueGrowth: growth(current.revenue, previous?.revenue ?? 0), orderGrowth: growth(current.orders, previous?.orders ?? 0) },
    roas: currentAdSpend > 0 ? round(current.revenue / currentAdSpend, 2) : 0,
    avgOrderValue: current.orders > 0 ? Math.round(current.revenue / current.orders) : 0,
    currentAdSpend,
    profitMargins: totals.map((m) => ({ month: m.month, year: m.year, margin: m.revenue > 0 ? (m.profit / m.revenue) * 100 : 0 })),
    monthlyData,
  };
}
