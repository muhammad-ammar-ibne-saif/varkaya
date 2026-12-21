import { Router } from "express";
import { prisma } from "@varkaya/database";
export const financeRouter = Router();

// Get finance dashboard summary
financeRouter.get("/dashboard", async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Current month orders and revenue
    const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

    const [orders, expenses, report] = await Promise.all([
      prisma.order.aggregate({
        where: { createdAt: { gte: startOfMonth, lte: endOfMonth } },
        _sum: { total: true, discount: true },
        _count: true,
      }),
      prisma.expense.aggregate({
        where: { date: { gte: startOfMonth, lte: endOfMonth } },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.financeReport.findUnique({
        where: { month_year: { month: currentMonth, year: currentYear } },
      }),
    ]);

    const totalRevenue = Number(orders._sum.total || 0);
    const totalExpenses = Number(expenses._sum.amount || 0);
    const totalOrders = orders._count;
    const profit = totalRevenue - totalExpenses;

    // Last 6 months trend
    const months: { month: number; year: number; revenue: number; expenses: number; orders: number; profit: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - 1 - i, 1);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      const mStart = new Date(y, m - 1, 1);
      const mEnd = new Date(y, m, 0, 23, 59, 59);

      const [mOrders, mExpenses] = await Promise.all([
        prisma.order.aggregate({
          where: { createdAt: { gte: mStart, lte: mEnd } },
          _sum: { total: true },
          _count: true,
        }),
        prisma.expense.aggregate({
          where: { date: { gte: mStart, lte: mEnd } },
          _sum: { amount: true },
        }),
      ]);

      const rev = Number(mOrders._sum.total || 0);
      const exp = Number(mExpenses._sum.amount || 0);
      months.push({ month: m, year: y, revenue: rev, expenses: exp, orders: mOrders._count, profit: rev - exp });
    }

    // Expense breakdown by category
    const expensesByCategory = await prisma.expense.groupBy({
      by: ["category"],
      where: { date: { gte: startOfMonth, lte: endOfMonth } },
      _sum: { amount: true },
      _count: true,
    });

    // Ad spend by platform
    const adSpendByPlatform = await prisma.expense.groupBy({
      by: ["platform"],
      where: {
        date: { gte: startOfMonth, lte: endOfMonth },
        category: "advertising",
      },
      _sum: { amount: true },
    });

    res.json({
      currentMonth: { month: currentMonth, year: currentYear, revenue: totalRevenue, expenses: totalExpenses, orders: totalOrders, profit, discounts: Number(orders._sum.discount || 0) },
      trend: months,
      expensesByCategory: expensesByCategory.map((e: { category: string; _sum: { amount: unknown }; _count: number }) => ({ category: e.category, amount: Number(e._sum.amount || 0), count: e._count })),
      adSpendByPlatform: adSpendByPlatform.map((a: { platform: string | null; _sum: { amount: unknown } }) => ({ platform: a.platform || "unknown", amount: Number(a._sum.amount || 0) })),
      report,
    });
  } catch (err) {
    console.error("Finance dashboard error:", err);
    res.status(500).json({ error: "Failed to load finance dashboard" });
  }
});

// CRUD for expenses
financeRouter.get("/expenses", async (req, res) => {
  try {
    const { month, year, category, page = "1", limit = "20" } = req.query;
    const take = Math.min(Number(limit), 100);
    const skip = (Number(page) - 1) * take;

    const where: Record<string, unknown> = {};
    if (category) where.category = category;
    if (month && year) {
      const m = Number(month);
      const y = Number(year);
      where.date = { gte: new Date(y, m - 1, 1), lte: new Date(y, m, 0, 23, 59, 59) };
    }

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({ where, orderBy: { date: "desc" }, take, skip }),
      prisma.expense.count({ where }),
    ]);

    res.json({ expenses, total, page: Number(page), pages: Math.ceil(total / take) });
  } catch (err) {
    console.error("List expenses error:", err);
    res.status(500).json({ error: "Failed to list expenses" });
  }
});

financeRouter.post("/expenses", async (req, res) => {
  try {
    const { title, amount, category, platform, description, date, recurring } = req.body;
    const d = date ? new Date(date) : new Date();
    const expense = await prisma.expense.create({
      data: {
        title,
        amount: Number(amount),
        category,
        platform: platform || null,
        description: description || null,
        date: d,
        recurring: recurring || false,
        periodMonth: d.getMonth() + 1,
        periodYear: d.getFullYear(),
      },
    });
    res.status(201).json(expense);
  } catch (err) {
    console.error("Create expense error:", err);
    res.status(500).json({ error: "Failed to create expense" });
  }
});

financeRouter.put("/expenses/:id", async (req, res) => {
  try {
    const { title, amount, category, platform, description, date, recurring } = req.body;
    const expense = await prisma.expense.update({
      where: { id: req.params.id },
      data: {
        ...(title && { title }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(category && { category }),
        ...(platform !== undefined && { platform }),
        ...(description !== undefined && { description }),
        ...(date && { date: new Date(date) }),
        ...(recurring !== undefined && { recurring }),
      },
    });
    res.json(expense);
  } catch (err) {
    console.error("Update expense error:", err);
    res.status(500).json({ error: "Failed to update expense" });
  }
});

financeRouter.delete("/expenses/:id", async (req, res) => {
  try {
    await prisma.expense.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    console.error("Delete expense error:", err);
    res.status(500).json({ error: "Failed to delete expense" });
  }
});

// Generate/update monthly report
financeRouter.post("/reports/generate", async (req, res) => {
  try {
    const { month, year } = req.body;
    const m = Number(month);
    const y = Number(year);
    const mStart = new Date(y, m - 1, 1);
    const mEnd = new Date(y, m, 0, 23, 59, 59);

    const [orders, expenses, adExpenses] = await Promise.all([
      prisma.order.aggregate({
        where: { createdAt: { gte: mStart, lte: mEnd } },
        _sum: { total: true, discount: true, shippingCost: true },
        _count: true,
      }),
      prisma.expense.aggregate({
        where: { date: { gte: mStart, lte: mEnd } },
        _sum: { amount: true },
      }),
      prisma.expense.aggregate({
        where: { date: { gte: mStart, lte: mEnd }, category: "advertising" },
        _sum: { amount: true },
      }),
    ]);

    const totalRevenue = Number(orders._sum.total || 0);
    const totalExpense = Number(expenses._sum.amount || 0);
    const adSpend = Number(adExpenses._sum.amount || 0);

    const expenseBreakdown = await prisma.expense.groupBy({
      by: ["category"],
      where: { date: { gte: mStart, lte: mEnd } },
      _sum: { amount: true },
    });

    const report = await prisma.financeReport.upsert({
      where: { month_year: { month: m, year: y } },
      update: {
        totalRevenue,
        totalExpense,
        totalOrders: orders._count,
        adSpend,
        profit: totalRevenue - totalExpense,
        breakdown: {
          discounts: Number(orders._sum.discount || 0),
          shipping: Number(orders._sum.shippingCost || 0),
          categories: expenseBreakdown.map((e: { category: string; _sum: { amount: unknown } }) => ({ category: e.category, amount: Number(e._sum.amount || 0) })),
        },
      },
      create: {
        month: m,
        year: y,
        totalRevenue,
        totalExpense,
        totalOrders: orders._count,
        adSpend,
        profit: totalRevenue - totalExpense,
        breakdown: {
          discounts: Number(orders._sum.discount || 0),
          shipping: Number(orders._sum.shippingCost || 0),
          categories: expenseBreakdown.map((e: { category: string; _sum: { amount: unknown } }) => ({ category: e.category, amount: Number(e._sum.amount || 0) })),
        },
      },
    });

    res.json(report);
  } catch (err) {
    console.error("Generate report error:", err);
    res.status(500).json({ error: "Failed to generate report" });
  }
});

// Get monthly reports
financeRouter.get("/reports", async (req, res) => {
  try {
    const reports = await prisma.financeReport.findMany({
      orderBy: [{ year: "desc" }, { month: "desc" }],
      take: 12,
    });
    res.json(reports);
  } catch (err) {
    console.error("List reports error:", err);
    res.status(500).json({ error: "Failed to list reports" });
  }
});

// Webhook endpoint for n8n to push expenses
financeRouter.post("/webhook/expense", async (req, res) => {
  try {
    const { title, amount, category, platform, description, date } = req.body;
    const d = date ? new Date(date) : new Date();
    const expense = await prisma.expense.create({
      data: {
        title,
        amount: Number(amount),
        category: category || "other",
        platform: platform || null,
        description: description || null,
        date: d,
        periodMonth: d.getMonth() + 1,
        periodYear: d.getFullYear(),
      },
    });
    res.status(201).json(expense);
  } catch (err) {
    console.error("Webhook expense error:", err);
    res.status(500).json({ error: "Failed to create expense via webhook" });
  }
});
