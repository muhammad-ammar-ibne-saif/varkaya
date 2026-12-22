"use client";

import { Edit, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { BarChart, BarList, CHART_COLORS } from "@/components/bar-chart";
import { checkFields, FieldDef, FormFields, toBody, Values } from "@/components/form-fields";
import { useAction } from "@/components/toast";
import { Button, Card, Empty, ErrorBox, IconButton, Load, Modal, Page, Pager, Select, Stat, Table, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatDateTime, money, MONTHS, today } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

interface Month { month: number; year: number; revenue: number; expenses: number; orders: number; profit: number }
interface Dashboard { currentMonth: Month & { discounts: number }; trend: Month[]; expensesByCategory: { category: string; amount: number }[]; adSpendByPlatform: { platform: string; amount: number }[] }
interface Expense { id: string; title: string; amount: string; category: string; platform: string | null; description: string | null; date: string; recurring: boolean }
interface Report { id: string; month: number; year: number; totalRevenue: string; totalExpense: string; totalOrders: number; adSpend: string; profit: string; updatedAt: string }
interface Breakthrough {
  cumulative: { revenue: number; expenses: number; profit: number; orders: number };
  breakEven: { reached: boolean; monthsToBreakEven: number | null; avgMonthlyProfit: number };
  growth: { revenueGrowth: number; orderGrowth: number };
  roas: number;
  avgOrderValue: number;
  currentAdSpend: number;
  monthlyData: (Month & { cumProfit: number })[];
}

const CATEGORIES: Record<string, string> = { advertising: "Advertising", marketing: "Other marketing", inventory: "Fabric and stock", shipping: "Delivery", platform: "Website and tools", salary: "Salaries", operations: "Operations", other: "Other" };
const PLATFORMS = ["Instagram", "Facebook", "WhatsApp", "TikTok", "Google"];
const platformName = (value: string) => PLATFORMS.find((p) => p.toLowerCase() === value.toLowerCase()) ?? (value === "unknown" ? "Not given" : value);
const monthName = (m: { month: number; year: number }) => `${MONTHS[m.month - 1]} ${m.year}`;
const percent = (n: number) => `${n > 0 ? "+" : ""}${n}%`;
const [YEAR, MONTH] = today().split("-").map(Number);
const YEARS = Array.from({ length: Math.max(YEAR - 2023, 1) }, (_, i) => YEAR - i);

type Tab = "overview" | "expenses" | "breakthrough" | "reports";

export default function FinancePage() {
  const [tab, setTab] = useState<Tab>("overview");
  return (
    <Page wide title="Finance" subtitle="Sales come from orders. Expenses are entered here or added by your n8n workflows.">
      <Tabs<Tab> value={tab} onChange={setTab} options={[{ value: "overview", label: "This month" }, { value: "expenses", label: "Expenses" }, { value: "breakthrough", label: "Breakthrough" }, { value: "reports", label: "Monthly reports" }]} />
      {tab === "overview" && <Overview />}
      {tab === "expenses" && <Expenses />}
      {tab === "breakthrough" && <BreakthroughTab />}
      {tab === "reports" && <Reports />}
    </Page>
  );
}

function SalesChart({ months }: { months: Month[] }) {
  return <BarChart title="Sales and expenses per month" series={[{ name: "Sales", color: CHART_COLORS[0] }, { name: "Expenses", color: CHART_COLORS[1] }]} points={months.map((m) => ({ label: monthName(m), short: MONTHS[m.month - 1], values: [m.revenue, m.expenses] }))} />;
}

function Overview() {
  const state = useLoad<Dashboard>("/api/admin/finance/dashboard");
  return (
    <Load state={state}>
      {({ currentMonth: m, trend, expensesByCategory, adSpendByPlatform }) => (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            <Stat label={`Sales in ${monthName(m)}`} value={money(m.revenue)} hint={`${m.orders} orders`} />
            <Stat label="Expenses" value={money(m.expenses)} />
            <Stat label={m.profit < 0 ? "Loss" : "Profit"} value={money(Math.abs(m.profit))} hint={m.revenue > 0 && `${((m.profit / m.revenue) * 100).toFixed(1)}% of sales`} />
            <Stat label="Discounts given" value={money(m.discounts)} />
          </div>
          <Card title="The last 6 months"><SalesChart months={trend} /></Card>
          <div className="grid lg:grid-cols-2 gap-5 items-start">
            <Card title="Where the money went">{expensesByCategory.length === 0 ? <Empty>No expenses this month.</Empty> : <BarList rows={[...expensesByCategory].sort((a, b) => b.amount - a.amount).map((e) => ({ label: CATEGORIES[e.category] ?? e.category, value: e.amount, text: money(e.amount) }))} />}</Card>
            <Card title="Advertising by platform">{adSpendByPlatform.length === 0 ? <Empty>No advertising this month.</Empty> : <BarList rows={[...adSpendByPlatform].sort((a, b) => b.amount - a.amount).map((e) => ({ label: platformName(e.platform), value: e.amount, text: money(e.amount) }))} />}</Card>
          </div>
        </div>
      )}
    </Load>
  );
}

const FIELDS: FieldDef[] = [
  { key: "title", label: "What was it for", required: true, max: 200, placeholder: "Instagram ads" },
  { key: "amount", label: "Amount in rupees", type: "number", required: true, max: 100_000_000 },
  { key: "date", label: "Date", type: "date", required: true },
  { key: "category", label: "Category", type: "select", options: Object.entries(CATEGORIES).map(([value, label]) => ({ value, label })) },
  { key: "platform", label: "Platform", type: "select", options: [{ value: "", label: "None" }, ...PLATFORMS.map((p) => ({ value: p.toLowerCase(), label: p }))] },
  { key: "description", label: "Note", type: "textarea", max: 1000 },
];

function Expenses() {
  const { busy, run } = useAction();
  const [month, setMonth] = useState(MONTH);
  const [year, setYear] = useState(YEAR);
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const query = new URLSearchParams({ month: String(month), year: String(year), category, page: String(page) });
  const state = useLoad<{ expenses: Expense[]; pages: number }>(`/api/admin/finance/expenses?${query}`);
  const filter = <T,>(set: (value: T) => void) => (value: T) => { set(value); setPage(1); };

  async function remove(e: Expense) {
    if (!confirm(`Delete “${e.title}” of ${money(e.amount)}?`)) return;
    await run(() => api(`/api/admin/finance/expenses/${e.id}`, { method: "DELETE" }), "Expense deleted");
    await state.reload();
  }

  return (
    <>
      <div className="flex flex-wrap items-end gap-3 mb-4">
        <Select label="Month" wrapperClass="w-28" value={month} onChange={(e) => filter(setMonth)(Number(e.target.value))}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select>
        <Select label="Year" wrapperClass="w-28" value={year} onChange={(e) => filter(setYear)(Number(e.target.value))}>{YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
        <Select label="Category" wrapperClass="w-48" value={category} onChange={(e) => filter(setCategory)(e.target.value)}><option value="">All</option>{Object.entries(CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        <Button className="ml-auto" onClick={() => setEditing("new")}><Plus size={16} />Add expense</Button>
      </div>
      <Load state={state}>
        {({ expenses, pages }) => (
          <>
            <Table head={[{ label: "Date" }, { label: "Expense" }, { label: "Category" }, { label: "Amount", right: true }, { label: "", right: true }]} empty={expenses.length === 0 && "No expenses for this month."}>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="p-3 whitespace-nowrap">{formatDate(e.date)}</td>
                  <td className="p-3">{e.title}{e.description && <div className="text-xs text-gray-600 whitespace-pre-line">{e.description}</div>}</td>
                  <td className="p-3">{CATEGORIES[e.category] ?? e.category}{e.platform && <div className="text-xs text-gray-600">{platformName(e.platform)}</div>}</td>
                  <td className="p-3 text-right whitespace-nowrap font-medium">{money(e.amount)}</td>
                  <td className="p-3"><div className="flex justify-end"><IconButton label={`Edit ${e.title}`} onClick={() => setEditing(e)}><Edit size={16} /></IconButton><IconButton label={`Delete ${e.title}`} disabled={busy} onClick={() => remove(e)} className="!text-red-700"><Trash2 size={16} /></IconButton></div></td>
                </tr>
              ))}
            </Table>
            <Pager page={page} pages={pages} onChange={setPage} />
          </>
        )}
      </Load>
      {editing && <ExpenseEditor expense={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await state.reload(); }} />}
    </>
  );
}

function ExpenseEditor({ expense, onClose, onSaved }: { expense: Expense | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const { busy, run } = useAction();
  const [error, setError] = useState("");
  const [values, setValues] = useState<Values>(expense ? { ...expense, amount: Number(expense.amount), date: new Date(expense.date).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }) } : { date: today(), category: "advertising" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkFields(FIELDS, values) || (Number(values.amount) > 0 ? "" : "The amount must be more than 0.");
    setError(problem);
    if (problem) return;
    // Noon in Pakistan, so the day is the same in every time zone that matters here.
    const body = { ...toBody(FIELDS, values), date: `${values.date}T12:00:00+05:00` };
    if (await run(() => api(`/api/admin/finance/expenses${expense ? `/${expense.id}` : ""}`, { method: expense ? "PUT" : "POST", body }), "Expense saved")) await onSaved();
  }

  return (
    <Modal title={expense ? "Edit expense" : "Add expense"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {error && <ErrorBox message={error} />}
        <FormFields fields={FIELDS} values={values} onChange={setValues} />
        <div className="flex gap-2 mt-6"><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button><Button variant="secondary" onClick={onClose}>Cancel</Button></div>
      </form>
    </Modal>
  );
}

function breakEvenText({ cumulative, breakEven }: Breakthrough): string {
  if (cumulative.revenue === 0 && cumulative.expenses === 0) return "There are no sales or expenses yet.";
  if (breakEven.reached) return `Your sales have paid back all your expenses, and ${money(cumulative.profit)} is left.`;
  const missing = `You still need ${money(-cumulative.profit)} to pay back all your expenses.`;
  if (breakEven.monthsToBreakEven === null) return `${missing} At the moment you lose money in an average month, so there is no date in sight.`;
  return `${missing} At your average profit of ${money(breakEven.avgMonthlyProfit)} a month, that takes about ${breakEven.monthsToBreakEven} ${breakEven.monthsToBreakEven === 1 ? "month" : "months"}.`;
}

function BreakthroughTab() {
  const state = useLoad<Breakthrough>("/api/admin/finance/breakthrough?months=12");
  return (
    <Load state={state}>
      {(b) => (
        <div className="space-y-5">
          <Card title={b.breakEven.reached && b.cumulative.revenue > 0 ? "You have broken even" : "Not broken even yet"}><p className="text-sm">{breakEvenText(b)}</p></Card>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            <Stat label="All sales" value={money(b.cumulative.revenue)} hint={`${b.cumulative.orders} orders`} />
            <Stat label="All expenses" value={money(b.cumulative.expenses)} />
            <Stat label="Average order this month" value={money(b.avgOrderValue)} />
            <Stat label="Sales per rupee of advertising" value={b.currentAdSpend > 0 ? `Rs. ${b.roas}` : "No ads"} hint={b.currentAdSpend > 0 ? `${money(b.currentAdSpend)} spent this month` : "Nothing spent this month"} />
          </div>
          <Card title="The last 12 months"><p className="text-sm text-gray-600 mb-4">Compared with last month so far: sales {percent(b.growth.revenueGrowth)}, orders {percent(b.growth.orderGrowth)}.</p><SalesChart months={b.monthlyData} /></Card>
          <Table head={[{ label: "Month" }, { label: "Orders", right: true }, { label: "Sales", right: true }, { label: "Expenses", right: true }, { label: "Profit", right: true }, { label: "Profit so far", right: true }]}>
            {[...b.monthlyData].reverse().map((m) => <tr key={monthName(m)}><td className="p-3 whitespace-nowrap">{monthName(m)}</td>{[m.orders, money(m.revenue), money(m.expenses), money(m.profit), money(m.cumProfit)].map((v, i) => <td key={i} className="p-3 text-right whitespace-nowrap tabular-nums">{v}</td>)}</tr>)}
          </Table>
        </div>
      )}
    </Load>
  );
}

function Reports() {
  const { busy, run } = useAction();
  const [month, setMonth] = useState(MONTH);
  const [year, setYear] = useState(YEAR);
  const state = useLoad<Report[]>("/api/admin/finance/reports");

  async function generate() {
    await run(() => api("/api/admin/finance/reports/generate", { method: "POST", body: { month, year } }), `Report for ${MONTHS[month - 1]} ${year} is ready`);
    await state.reload();
  }

  return (
    <>
      <p className="text-sm text-gray-600 mb-4">Your n8n workflow creates last month’s report on the 1st. You can also create or refresh one here.</p>
      <div className="flex flex-wrap items-end gap-3 mb-5">
        <Select label="Month" wrapperClass="w-28" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select>
        <Select label="Year" wrapperClass="w-28" value={year} onChange={(e) => setYear(Number(e.target.value))}>{YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
        <Button disabled={busy} onClick={generate}>{busy ? "Working…" : "Create report"}</Button>
      </div>
      <Load state={state}>
        {(reports) => (
          <Table head={[{ label: "Month" }, { label: "Orders", right: true }, { label: "Sales", right: true }, { label: "Expenses", right: true }, { label: "Advertising", right: true }, { label: "Profit", right: true }, { label: "Updated" }]} empty={reports.length === 0 && "No reports yet."}>
            {reports.map((r) => <tr key={r.id}><td className="p-3 font-medium whitespace-nowrap">{monthName(r)}</td>{[r.totalOrders, money(r.totalRevenue), money(r.totalExpense), money(r.adSpend), money(r.profit)].map((v, i) => <td key={i} className="p-3 text-right whitespace-nowrap tabular-nums">{v}</td>)}<td className="p-3 whitespace-nowrap text-gray-600">{formatDateTime(r.updatedAt)}</td></tr>)}
          </Table>
        )}
      </Load>
    </>
  );
}
