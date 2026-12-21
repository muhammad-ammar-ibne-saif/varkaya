"use client";

import { useState, useEffect, useCallback } from "react";
import {
  DollarSign, TrendingUp, TrendingDown, ShoppingCart,
  Plus, Trash2, BarChart3, PieChart, Calendar, Download,
  Instagram, Facebook, MessageCircle, Megaphone, Package,
  Truck, Users, Wrench, X, Target, Zap, ArrowUpRight, ArrowDownRight
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  platform: string | null;
  description: string | null;
  date: string;
  recurring: boolean;
}

interface DashboardData {
  currentMonth: {
    month: number;
    year: number;
    revenue: number;
    expenses: number;
    orders: number;
    profit: number;
    discounts: number;
  };
  trend: { month: number; year: number; revenue: number; expenses: number; orders: number; profit: number }[];
  expensesByCategory: { category: string; amount: number; count: number }[];
  adSpendByPlatform: { platform: string; amount: number }[];
}

interface BreakthroughData {
  cumulative: { revenue: number; expenses: number; profit: number; orders: number };
  breakEven: { reached: boolean; monthsToBreakEven: number; avgMonthlyProfit: number };
  growth: { revenueGrowth: number; orderGrowth: number };
  roas: number;
  avgOrderValue: number;
  currentAdSpend: number;
  profitMargins: { month: number; year: number; margin: number }[];
  monthlyData: { month: number; year: number; revenue: number; expenses: number; profit: number; cumRevenue: number; cumExpenses: number; cumProfit: number; orders: number }[];
}

const CATEGORIES = [
  { value: "advertising", label: "Advertising", icon: Megaphone },
  { value: "inventory", label: "Inventory & Stock", icon: Package },
  { value: "shipping", label: "Shipping & Logistics", icon: Truck },
  { value: "platform", label: "Platform Fees", icon: BarChart3 },
  { value: "salary", label: "Salaries", icon: Users },
  { value: "operations", label: "Operations", icon: Wrench },
  { value: "other", label: "Other", icon: DollarSign },
];

const PLATFORMS = [
  { value: "instagram", label: "Instagram", icon: Instagram },
  { value: "facebook", label: "Facebook", icon: Facebook },
  { value: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { value: "google", label: "Google Ads", icon: Megaphone },
  { value: "tiktok", label: "TikTok", icon: Megaphone },
  { value: "other", label: "Other", icon: DollarSign },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatCurrency(n: number) {
  return `Rs. ${n.toLocaleString()}`;
}

export default function FinancePage() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [breakthrough, setBreakthrough] = useState<BreakthroughData | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [tab, setTab] = useState<"overview" | "expenses" | "reports" | "breakthrough">("overview");
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());

  const token = typeof window !== "undefined" ? localStorage.getItem("varkaya_token") : null;
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/admin/finance/dashboard`, { headers });
      if (res.ok) setDashboard(await res.json());
    } catch {}
  }, []);

  const fetchBreakthrough = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/admin/finance/breakthrough?months=12`, { headers });
      if (res.ok) setBreakthrough(await res.json());
    } catch {}
  }, []);

  const fetchExpenses = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/admin/finance/expenses?month=${filterMonth}&year=${filterYear}&limit=50`, { headers });
      if (res.ok) {
        const data = await res.json();
        setExpenses(data.expenses);
      }
    } catch {}
  }, [filterMonth, filterYear]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchDashboard(), fetchExpenses(), fetchBreakthrough()]).finally(() => setLoading(false));
  }, [fetchDashboard, fetchExpenses]);

  const deleteExpense = async (id: string) => {
    if (!confirm("Delete this expense?")) return;
    await fetch(`${API}/api/admin/finance/expenses/${id}`, { method: "DELETE", headers });
    fetchExpenses();
    fetchDashboard();
  };

  const generateReport = async () => {
    await fetch(`${API}/api/admin/finance/reports/generate`, {
      method: "POST",
      headers,
      body: JSON.stringify({ month: filterMonth, year: filterYear }),
    });
    fetchDashboard();
    alert(`Report generated for ${MONTHS[filterMonth - 1]} ${filterYear}`);
  };

  if (loading) return <div className="p-8 text-center text-gray-400">Loading finance data...</div>;

  const cm = dashboard?.currentMonth;
  const profitMargin = cm && cm.revenue > 0 ? ((cm.profit / cm.revenue) * 100).toFixed(1) : "0";
  const maxTrendVal = dashboard ? Math.max(...dashboard.trend.map((t) => Math.max(t.revenue, t.expenses)), 1) : 1;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Finance & Expenses</h1>
          <p className="text-sm text-gray-500 mt-1">Track revenue, expenses, and profitability</p>
        </div>
        <div className="flex gap-2">
          <button onClick={generateReport} className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-sm rounded-lg hover:bg-gray-200">
            <Download size={14} /> Generate Report
          </button>
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-1.5 px-4 py-2 bg-[#7B2332] text-white text-sm rounded-lg hover:bg-[#6a1e2b]">
            <Plus size={14} /> Add Expense
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {(["overview", "expenses", "reports", "breakthrough"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm rounded-md transition-colors ${tab === t ? "bg-white shadow-sm font-medium" : "text-gray-500 hover:text-gray-700"}`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <KPICard title="Revenue" value={formatCurrency(cm?.revenue || 0)} icon={<DollarSign size={18} />} trend={cm && cm.revenue > 0 ? "+active" : ""} color="green" />
            <KPICard title="Expenses" value={formatCurrency(cm?.expenses || 0)} icon={<TrendingDown size={18} />} color="red" />
            <KPICard title="Profit" value={formatCurrency(cm?.profit || 0)} icon={<TrendingUp size={18} />} subtitle={`${profitMargin}% margin`} color={(cm?.profit || 0) >= 0 ? "green" : "red"} />
            <KPICard title="Orders" value={String(cm?.orders || 0)} icon={<ShoppingCart size={18} />} color="blue" />
          </div>

          {/* Revenue vs Expenses Chart */}
          <div className="bg-white rounded-xl border p-6 mb-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><BarChart3 size={16} /> Revenue vs Expenses (6 Months)</h3>
            <div className="flex items-end gap-2 h-48">
              {dashboard?.trend.map((t, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex gap-0.5 items-end h-36">
                    <div
                      className="flex-1 bg-green-400/80 rounded-t transition-all"
                      style={{ height: `${(t.revenue / maxTrendVal) * 100}%`, minHeight: t.revenue > 0 ? 4 : 0 }}
                      title={`Revenue: ${formatCurrency(t.revenue)}`}
                    />
                    <div
                      className="flex-1 bg-red-400/60 rounded-t transition-all"
                      style={{ height: `${(t.expenses / maxTrendVal) * 100}%`, minHeight: t.expenses > 0 ? 4 : 0 }}
                      title={`Expenses: ${formatCurrency(t.expenses)}`}
                    />
                  </div>
                  <span className="text-[10px] text-gray-400">{MONTHS[t.month - 1]}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-4 mt-3 text-xs text-gray-400">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-400/80" /> Revenue</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400/60" /> Expenses</span>
            </div>
          </div>

          {/* Expense Breakdown + Ad Spend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="bg-white rounded-xl border p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><PieChart size={16} /> Expense Breakdown</h3>
              {dashboard?.expensesByCategory.length ? (
                <div className="space-y-3">
                  {dashboard.expensesByCategory.map((e) => {
                    const cat = CATEGORIES.find((c) => c.value === e.category);
                    const pct = cm?.expenses ? ((e.amount / cm.expenses) * 100).toFixed(0) : 0;
                    return (
                      <div key={e.category} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500">
                          {cat ? <cat.icon size={14} /> : <DollarSign size={14} />}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between text-sm">
                            <span>{cat?.label || e.category}</span>
                            <span className="font-medium">{formatCurrency(e.amount)}</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
                            <div className="bg-[#7B2332] rounded-full h-1.5" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                        <span className="text-xs text-gray-400 w-10 text-right">{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-400 py-8 text-center">No expenses this month</p>
              )}
            </div>

            <div className="bg-white rounded-xl border p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><Megaphone size={16} /> Ad Spend by Platform</h3>
              {dashboard?.adSpendByPlatform.length ? (
                <div className="space-y-3">
                  {dashboard.adSpendByPlatform.map((a) => {
                    const plat = PLATFORMS.find((p) => p.value === a.platform);
                    return (
                      <div key={a.platform} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-gray-500 shadow-sm">
                          {plat ? <plat.icon size={14} /> : <DollarSign size={14} />}
                        </div>
                        <span className="flex-1 text-sm">{plat?.label || a.platform}</span>
                        <span className="font-semibold text-sm">{formatCurrency(a.amount)}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-400 py-8 text-center">No ad spend tracked yet</p>
              )}
            </div>
          </div>
        </>
      )}

      {tab === "expenses" && (
        <>
          <div className="flex items-center gap-3 mb-4">
            <Calendar size={14} className="text-gray-400" />
            <select value={filterMonth} onChange={(e) => setFilterMonth(Number(e.target.value))} className="text-sm border rounded-lg px-3 py-2">
              {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
            <select value={filterYear} onChange={(e) => setFilterYear(Number(e.target.value))} className="text-sm border rounded-lg px-3 py-2">
              {[2024, 2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wider">
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Platform</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium">{exp.title}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">{CATEGORIES.find((c) => c.value === exp.category)?.label || exp.category}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{exp.platform || "—"}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{new Date(exp.date).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-right text-red-600">{formatCurrency(exp.amount)}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => deleteExpense(exp.id)} className="p-1.5 hover:bg-red-50 rounded text-red-400 hover:text-red-600">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                {expenses.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400 text-sm">No expenses for {MONTHS[filterMonth - 1]} {filterYear}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "reports" && (
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold mb-4">Monthly Reports</h3>
          <p className="text-sm text-gray-400 mb-6">Auto-generated on the 1st of each month via n8n, or click &ldquo;Generate Report&rdquo; manually.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {dashboard?.trend.map((t) => (
              <div key={`${t.year}-${t.month}`} className="p-4 bg-gray-50 rounded-xl">
                <div className="font-medium text-sm mb-2">{MONTHS[t.month - 1]} {t.year}</div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between"><span className="text-gray-400">Revenue</span><span className="text-green-600 font-medium">{formatCurrency(t.revenue)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-400">Expenses</span><span className="text-red-500 font-medium">{formatCurrency(t.expenses)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-400">Orders</span><span className="font-medium">{t.orders}</span></div>
                  <hr className="my-1" />
                  <div className="flex justify-between"><span className="text-gray-400">Profit</span><span className={`font-semibold ${t.profit >= 0 ? "text-green-600" : "text-red-600"}`}>{formatCurrency(t.profit)}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "breakthrough" && breakthrough && (
        <>
          {/* Cumulative KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <KPICard title="All-Time Revenue" value={formatCurrency(breakthrough.cumulative.revenue)} icon={<DollarSign size={18} />} color="green" />
            <KPICard title="All-Time Expenses" value={formatCurrency(breakthrough.cumulative.expenses)} icon={<TrendingDown size={18} />} color="red" />
            <KPICard title="Net Profit" value={formatCurrency(breakthrough.cumulative.profit)} icon={<Target size={18} />} color={breakthrough.cumulative.profit >= 0 ? "green" : "red"} />
            <KPICard title="Total Orders" value={breakthrough.cumulative.orders.toLocaleString()} icon={<ShoppingCart size={18} />} color="blue" />
          </div>

          {/* Break-Even + Growth + ROAS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-xl border p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${breakthrough.breakEven.reached ? "bg-green-50 text-green-600" : "bg-amber-50 text-amber-600"}`}>
                  <Target size={20} />
                </div>
                <div>
                  <div className="text-xs text-gray-400 uppercase tracking-wider">Break-Even</div>
                  <div className={`text-lg font-bold ${breakthrough.breakEven.reached ? "text-green-600" : "text-amber-600"}`}>
                    {breakthrough.breakEven.reached ? "Reached!" : `${breakthrough.breakEven.monthsToBreakEven} months away`}
                  </div>
                </div>
              </div>
              <div className="text-xs text-gray-400">
                Avg monthly profit: <span className={`font-medium ${breakthrough.breakEven.avgMonthlyProfit >= 0 ? "text-green-600" : "text-red-500"}`}>{formatCurrency(Math.round(breakthrough.breakEven.avgMonthlyProfit))}</span>
              </div>
            </div>

            <div className="bg-white rounded-xl border p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Zap size={20} />
                </div>
                <div>
                  <div className="text-xs text-gray-400 uppercase tracking-wider">Growth (MoM)</div>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 text-sm font-semibold">
                      {breakthrough.growth.revenueGrowth >= 0 ? <ArrowUpRight size={14} className="text-green-500" /> : <ArrowDownRight size={14} className="text-red-500" />}
                      {Math.abs(breakthrough.growth.revenueGrowth)}% revenue
                    </span>
                    <span className="flex items-center gap-1 text-sm font-semibold">
                      {breakthrough.growth.orderGrowth >= 0 ? <ArrowUpRight size={14} className="text-green-500" /> : <ArrowDownRight size={14} className="text-red-500" />}
                      {Math.abs(breakthrough.growth.orderGrowth)}% orders
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-xs text-gray-400">Avg order value: <span className="font-medium text-gray-700">{formatCurrency(breakthrough.avgOrderValue)}</span></div>
            </div>

            <div className="bg-white rounded-xl border p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Megaphone size={20} />
                </div>
                <div>
                  <div className="text-xs text-gray-400 uppercase tracking-wider">ROAS</div>
                  <div className="text-lg font-bold">{breakthrough.roas > 0 ? `${breakthrough.roas}x` : "N/A"}</div>
                </div>
              </div>
              <div className="text-xs text-gray-400">
                Ad spend this month: <span className="font-medium text-gray-700">{formatCurrency(breakthrough.currentAdSpend)}</span>
              </div>
            </div>
          </div>

          {/* Cumulative P&L Chart */}
          <div className="bg-white rounded-xl border p-6 mb-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><BarChart3 size={16} /> Cumulative Profit & Loss (12 Months)</h3>
            {(() => {
              const data = breakthrough.monthlyData;
              const maxVal = Math.max(...data.map((d) => Math.max(Math.abs(d.cumProfit), d.cumRevenue)), 1);
              return (
                <div className="flex items-end gap-1.5 h-52">
                  {data.map((d, i) => {
                    const height = Math.abs(d.cumProfit) / maxVal * 100;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div className="text-[9px] font-medium text-gray-500">{formatCurrency(d.cumProfit)}</div>
                        <div className="w-full flex items-end justify-center h-36">
                          <div
                            className={`w-full rounded-t transition-all ${d.cumProfit >= 0 ? "bg-green-400/80" : "bg-red-400/60"}`}
                            style={{ height: `${Math.max(height, 2)}%` }}
                            title={`Cumulative P&L: ${formatCurrency(d.cumProfit)}`}
                          />
                        </div>
                        <span className="text-[10px] text-gray-400">{MONTHS[d.month - 1]}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Profit Margin Trend */}
          <div className="bg-white rounded-xl border p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><TrendingUp size={16} /> Profit Margin Trend</h3>
            <div className="flex items-end gap-2 h-40">
              {breakthrough.profitMargins.map((pm, i) => {
                const maxMargin = Math.max(...breakthrough.profitMargins.map((p) => Math.abs(p.margin)), 1);
                const height = Math.abs(pm.margin) / maxMargin * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="text-[9px] font-medium text-gray-500">{pm.margin.toFixed(1)}%</div>
                    <div className="w-full flex items-end justify-center h-24">
                      <div
                        className={`w-full rounded-t ${pm.margin >= 0 ? "bg-emerald-400/70" : "bg-red-400/50"}`}
                        style={{ height: `${Math.max(height, 2)}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-gray-400">{MONTHS[pm.month - 1]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {showAddModal && <AddExpenseModal onClose={() => setShowAddModal(false)} onSave={() => { setShowAddModal(false); fetchExpenses(); fetchDashboard(); }} />}
    </div>
  );
}

function KPICard({ title, value, icon, subtitle, trend, color }: { title: string; value: string; icon: React.ReactNode; subtitle?: string; trend?: string; color: string }) {
  const bg = color === "green" ? "bg-green-50" : color === "red" ? "bg-red-50" : "bg-blue-50";
  const iconColor = color === "green" ? "text-green-600" : color === "red" ? "text-red-500" : "text-blue-600";
  return (
    <div className="bg-white rounded-xl border p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-400 uppercase tracking-wider">{title}</span>
        <div className={`w-8 h-8 rounded-lg ${bg} ${iconColor} flex items-center justify-center`}>{icon}</div>
      </div>
      <div className="text-xl font-bold">{value}</div>
      {subtitle && <div className="text-xs text-gray-400 mt-1">{subtitle}</div>}
      {trend && <div className="text-xs text-green-600 mt-1">{trend}</div>}
    </div>
  );
}

function AddExpenseModal({ onClose, onSave }: { onClose: () => void; onSave: () => void }) {
  const [form, setForm] = useState({ title: "", amount: "", category: "advertising", platform: "", description: "", date: new Date().toISOString().split("T")[0], recurring: false });
  const [saving, setSaving] = useState(false);

  const token = typeof window !== "undefined" ? localStorage.getItem("varkaya_token") : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.amount) return;
    setSaving(true);
    try {
      await fetch(`${API}/api/admin/finance/expenses`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      onSave();
    } catch {
      alert("Failed to save expense");
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-lg">Add Expense</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-500 block mb-1">Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="e.g. Instagram Ads - December" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Amount (Rs.) *</label>
              <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="5000" required />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Date</label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Platform</label>
              <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="">None</option>
                {PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 block mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} placeholder="Optional notes..." />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })} className="rounded" />
            Recurring monthly expense
          </label>
          <button type="submit" disabled={saving} className="w-full py-2.5 bg-[#7B2332] text-white text-sm font-medium rounded-lg hover:bg-[#6a1e2b] disabled:opacity-50">
            {saving ? "Saving..." : "Add Expense"}
          </button>
        </form>
      </div>
    </div>
  );
}
