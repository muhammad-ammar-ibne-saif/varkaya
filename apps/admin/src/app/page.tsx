"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Badge, Card, Empty, Load, Page, Stat } from "@/components/ui";
import { formatDateTime, money } from "@/lib/format";
import { orderStatus } from "@/lib/orders";
import { useLoad } from "@/lib/use-load";

interface Stats { totalOrders: number; totalRevenue: number; paidRevenue: number; pendingOrders: number; todayOrders: number }
interface RecentOrder { id: string; orderNumber: string; customerName: string; total: string; status: string; createdAt: string }
interface StockAlert { id: string; name: string; slug: string; variants: { id: string; size: string | null; color: string | null; stock: number }[] }

export default function DashboardPage() {
  const { admin } = useAuth();
  const stats = useLoad<Stats>("/api/admin/orders/stats");
  const orders = useLoad<RecentOrder[]>("/api/admin/analytics/recent-orders");
  const alerts = useLoad<StockAlert[]>("/api/admin/inventory/alerts?limit=8");

  return (
    <Page wide title="Dashboard" subtitle={`Welcome back, ${admin?.name}.`}>
      <Load state={stats}>
        {(s) => (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-6">
            <Stat label="Orders today" value={s.todayOrders} />
            <Stat label="Orders waiting for you" value={s.pendingOrders} hint="Unpaid or not confirmed yet" />
            <Stat label="All sales" value={money(s.totalRevenue)} hint={`${money(s.paidRevenue)} received`} />
            <Stat label="All orders" value={s.totalOrders.toLocaleString("en-US")} />
          </div>
        )}
      </Load>
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <Card title="Latest orders" actions={<Link href="/orders" className="text-sm text-varkaya-primary hover:underline">All orders</Link>}>
          <Load state={orders}>
            {(list) => list.length === 0 ? <Empty>No orders yet.</Empty> : (
              <ul className="divide-y divide-gray-100 text-sm">
                {list.map((o) => {
                  const status = orderStatus(o.status);
                  return (
                    <li key={o.id}>
                      <Link href={`/orders/${o.id}`} className="py-3 flex flex-wrap items-center justify-between gap-2 hover:text-varkaya-primary">
                        <span><strong className="font-medium">{o.customerName}</strong><span className="block text-xs text-gray-500">{o.orderNumber}, {formatDateTime(o.createdAt)}</span></span>
                        <span className="flex items-center gap-3"><Badge color={status.color}>{status.label}</Badge>{money(o.total)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Load>
        </Card>
        <Card title="Running out" actions={<Link href="/inventory" className="text-sm text-varkaya-primary hover:underline">Inventory</Link>}>
          <Load state={alerts}>
            {(list) => list.length === 0 ? <Empty>Every product has enough stock.</Empty> : (
              <ul className="divide-y divide-gray-100 text-sm">
                {list.map((p) => (
                  <li key={p.id} className="py-3">
                    <Link href={`/products/${p.id}`} className="font-medium hover:text-varkaya-primary">{p.name}</Link>
                    <span className="block text-xs text-gray-600 mt-0.5">{p.variants.map((v) => `${[v.size, v.color].filter(Boolean).join(" ") || "Stock"}: ${v.stock || "sold out"}`).join(", ")}</span>
                  </li>
                ))}
              </ul>
            )}
          </Load>
        </Card>
      </div>
    </Page>
  );
}
