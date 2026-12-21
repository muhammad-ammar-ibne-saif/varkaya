"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { TrendingUp, Users, Package, ShoppingCart, Clock, DollarSign, BarChart3, ArrowUp, ArrowDown } from "lucide-react";

interface Overview {
  totalOrders: number;
  totalRevenue: number;
  monthlyOrders: number;
  weeklyOrders: number;
  totalCustomers: number;
  totalProducts: number;
  pendingOrders: number;
  publishedProducts: number;
}

interface RevenuePoint { date: string; revenue: number }
interface TopProduct { productId: string; name: string; image?: string; totalQuantity: number; totalRevenue: number; orderCount: number }
interface OrderStatus { status: string; count: number }
interface RecentOrder { id: string; orderNumber: string; customerName: string; total: number; status: string; createdAt: string; items: { product: { name: string } }[] }

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [revenue, setRevenue] = useState<RevenuePoint[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [orderStatuses, setOrderStatuses] = useState<OrderStatus[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);

  useEffect(() => {
    api<Overview>("/api/admin/analytics/overview").then(setOverview).catch(() => {});
    api<RevenuePoint[]>("/api/admin/analytics/revenue").then(setRevenue).catch(() => {});
    api<TopProduct[]>("/api/admin/analytics/top-products").then(setTopProducts).catch(() => {});
    api<OrderStatus[]>("/api/admin/analytics/order-status").then(setOrderStatuses).catch(() => {});
    api<RecentOrder[]>("/api/admin/analytics/recent-orders").then(setRecentOrders).catch(() => {});
  }, []);

  const maxRevenue = Math.max(...revenue.map((r) => r.revenue), 1);
  const totalStatusOrders = orderStatuses.reduce((s, o) => s + o.count, 0);

  const statusColors: Record<string, string> = {
    pending: "#B8956A",
    confirmed: "#3B82F6",
    processing: "#8B5CF6",
    shipped: "#F59E0B",
    delivered: "#5B6B4A",
    cancelled: "#EF4444",
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Business performance overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {[
          { label: "Total Revenue", value: overview ? `Rs. ${overview.totalRevenue.toLocaleString()}` : "—", icon: DollarSign, color: "bg-varkaya-primary" },
          { label: "Total Orders", value: overview?.totalOrders.toLocaleString() || "—", icon: ShoppingCart, color: "bg-varkaya-green" },
          { label: "Customers", value: overview?.totalCustomers.toLocaleString() || "—", icon: Users, color: "bg-blue-600" },
          { label: "Products Live", value: overview?.publishedProducts.toLocaleString() || "—", icon: Package, color: "bg-varkaya-gold" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-lg border border-gray-100 p-5 flex items-start gap-4">
              <div className={`${card.color} w-10 h-10 rounded-lg flex items-center justify-center`}>
                <Icon size={20} className="text-white" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">{card.label}</div>
                <div className="text-2xl font-semibold text-varkaya-dark mt-0.5">{card.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        {/* Revenue Chart */}
        <div className="col-span-2 bg-white rounded-lg border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light flex items-center gap-2">
              <BarChart3 size={16} /> Revenue (Last 30 Days)
            </h2>
            <span className="text-xs text-gray-400">
              {overview ? `Rs. ${overview.totalRevenue.toLocaleString()} total` : ""}
            </span>
          </div>
          <div className="flex items-end gap-[2px] h-48">
            {revenue.map((point) => {
              const height = maxRevenue > 0 ? (point.revenue / maxRevenue) * 100 : 0;
              return (
                <div key={point.date} className="flex-1 group relative">
                  <div
                    className="bg-varkaya-primary/70 hover:bg-varkaya-primary rounded-t transition-colors w-full"
                    style={{ height: `${Math.max(height, 1)}%` }}
                  />
                  <div className="hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-varkaya-dark text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10">
                    {new Date(point.date).toLocaleDateString("en-PK", { month: "short", day: "numeric" })}: Rs. {point.revenue.toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-2 text-[10px] text-gray-400">
            <span>{revenue[0]?.date ? new Date(revenue[0].date).toLocaleDateString("en-PK", { month: "short", day: "numeric" }) : ""}</span>
            <span>{revenue[revenue.length - 1]?.date ? new Date(revenue[revenue.length - 1].date).toLocaleDateString("en-PK", { month: "short", day: "numeric" }) : ""}</span>
          </div>
        </div>

        {/* Order Status */}
        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light mb-6">Order Status</h2>
          <div className="space-y-3">
            {orderStatuses.map((s) => {
              const pct = totalStatusOrders > 0 ? (s.count / totalStatusOrders) * 100 : 0;
              return (
                <div key={s.status}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="capitalize text-varkaya-dark font-medium">{s.status}</span>
                    <span className="text-gray-400">{s.count}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: statusColors[s.status] || "#999" }} />
                  </div>
                </div>
              );
            })}
          </div>
          {overview && (
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center gap-2">
              <Clock size={14} className="text-varkaya-gold" />
              <span className="text-xs text-gray-500">{overview.pendingOrders} pending</span>
              <span className="text-xs text-gray-300 mx-1">·</span>
              <TrendingUp size={14} className="text-varkaya-green" />
              <span className="text-xs text-gray-500">{overview.weeklyOrders} this week</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Top Products */}
        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light mb-4">Top Selling Products</h2>
          <div className="space-y-3">
            {topProducts.length === 0 && <p className="text-xs text-gray-400">No sales data yet</p>}
            {topProducts.map((product, i) => (
              <div key={product.productId} className="flex items-center gap-3">
                <span className="text-xs font-semibold text-gray-300 w-5">{i + 1}</span>
                <div className="w-10 h-10 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                  {product.image && <img src={product.image.startsWith("http") ? product.image : `${process.env.NEXT_PUBLIC_API_URL}${product.image}`} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-varkaya-dark truncate">{product.name}</div>
                  <div className="text-[10px] text-gray-400">{product.totalQuantity} sold · {product.orderCount} orders</div>
                </div>
                <span className="text-xs font-semibold text-varkaya-dark">Rs. {product.totalRevenue.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-text-light mb-4">Recent Orders</h2>
          <div className="space-y-3">
            {recentOrders.length === 0 && <p className="text-xs text-gray-400">No orders yet</p>}
            {recentOrders.map((order) => (
              <a key={order.id} href={`/orders`} className="flex items-center gap-3 hover:bg-gray-50 -mx-2 px-2 py-1.5 rounded transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-varkaya-dark">{order.orderNumber}</div>
                  <div className="text-[10px] text-gray-400">{order.customerName} · {order.items.map((i) => i.product.name).join(", ")}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-varkaya-dark">Rs. {Number(order.total).toLocaleString()}</div>
                  <div className={`text-[10px] capitalize ${order.status === "delivered" ? "text-varkaya-green" : order.status === "cancelled" ? "text-red-500" : "text-varkaya-gold"}`}>
                    {order.status}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
