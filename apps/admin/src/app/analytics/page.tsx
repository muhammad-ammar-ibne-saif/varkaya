"use client";

import Link from "next/link";
import { BarChart, BarList, CHART_COLORS } from "@/components/bar-chart";
import { Card, Empty, Load, Page, Stat, Thumb } from "@/components/ui";
import { money, plural } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/orders";
import { useLoad } from "@/lib/use-load";

interface Overview { totalOrders: number; totalRevenue: number; monthlyOrders: number; weeklyOrders: number; totalCustomers: number; totalProducts: number; pendingOrders: number; publishedProducts: number }
interface TopProduct { productId: string; name: string; image?: string; totalQuantity: number; totalRevenue: number; orderCount: number }

// The API sends plain days, so they must not move to another day in another time zone.
const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export default function AnalyticsPage() {
  const overview = useLoad<Overview>("/api/admin/analytics/overview");
  const revenue = useLoad<{ date: string; revenue: number }[]>("/api/admin/analytics/revenue");
  const top = useLoad<TopProduct[]>("/api/admin/analytics/top-products");
  const statuses = useLoad<{ status: string; count: number }[]>("/api/admin/analytics/order-status");

  return (
    <Page wide title="Analytics" subtitle="Cancelled orders are left out of all sales figures.">
      <Load state={overview}>
        {(o) => (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-5">
            <Stat label="All sales" value={money(o.totalRevenue)} />
            <Stat label="Orders in 30 days" value={o.monthlyOrders} hint={`${o.weeklyOrders} in the last 7 days, ${o.totalOrders} in total`} />
            <Stat label="Customer accounts" value={o.totalCustomers} />
            <Stat label="Products in the shop" value={o.publishedProducts} hint={`${o.totalProducts} including drafts`} />
          </div>
        )}
      </Load>
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <Card title="Sales in the last 30 days" className="lg:col-span-2">
          <Load state={revenue}>
            {(days) => (
              <>
                <p className="text-2xl font-semibold text-varkaya-dark mb-4">{money(days.reduce((sum, d) => sum + d.revenue, 0))}</p>
                <BarChart title="Sales per day" series={[{ name: "Sales", color: CHART_COLORS[0] }]} points={days.map((d) => ({ label: dayLabel(d.date), short: dayLabel(d.date), values: [d.revenue] }))} />
              </>
            )}
          </Load>
        </Card>
        <Card title="Orders by status">
          <Load state={statuses}>
            {(list) => list.length === 0 ? <Empty>No orders yet.</Empty> : <BarList rows={ORDER_STATUSES.map((s) => ({ label: s.label, value: list.find((x) => x.status === s.value)?.count ?? 0 })).filter((r) => r.value > 0).map((r) => ({ ...r, text: String(r.value) }))} />}
          </Load>
        </Card>
        <Card title="Best sellers" className="lg:col-span-3">
          <Load state={top}>
            {(list) => list.length === 0 ? <Empty>No sales yet.</Empty> : (
              <ol className="divide-y divide-gray-100 text-sm">
                {list.map((p) => (
                  <li key={p.productId} className="flex items-center gap-3 py-2.5">
                    <Thumb url={p.image} />
                    <span className="flex-1 min-w-0"><Link href={`/products/${p.productId}`} className="font-medium hover:text-varkaya-primary">{p.name}</Link><span className="block text-xs text-gray-600">{p.totalQuantity} sold in {plural(p.orderCount, "order")}</span></span>
                    <span className="font-medium whitespace-nowrap">{money(p.totalRevenue)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Load>
        </Card>
      </div>
    </Page>
  );
}
