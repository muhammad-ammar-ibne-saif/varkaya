"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerEmail: string;
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  createdAt: string;
  items: { id: string; name: string; quantity: number; price: number }[];
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-50 text-yellow-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-purple-50 text-purple-700",
  shipped: "bg-indigo-50 text-indigo-700",
  delivered: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
};

const paymentLabels: Record<string, string> = {
  card: "Card",
  jazzcash: "JazzCash",
  easypaisa: "EasyPaisa",
  cod: "COD",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    api<{ orders: Order[]; total: number }>(`/api/admin/orders?${params}`).then((data) => {
      setOrders(data.orders);
      setTotal(data.total);
    });
  }, [statusFilter]);

  async function updateStatus(orderId: string, status: string) {
    await api(`/api/admin/orders/${orderId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Orders</h1>
        <p className="text-sm text-gray-500 mt-1">{total} orders total</p>
      </div>

      <div className="flex gap-1 mb-5">
        {["all", "pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 text-xs rounded capitalize ${
              statusFilter === s
                ? "bg-varkaya-primary text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Order</th>
              <th className="text-left p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Customer</th>
              <th className="text-left p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Payment</th>
              <th className="text-right p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Total</th>
              <th className="text-center p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
              <th className="text-right p-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="p-3 font-medium text-varkaya-dark">{order.orderNumber}</td>
                <td className="p-3">
                  <div className="text-varkaya-dark">{order.customerName}</div>
                  <div className="text-xs text-gray-400">{order.customerEmail}</div>
                </td>
                <td className="p-3">
                  <span className="text-gray-600">{paymentLabels[order.paymentMethod] || order.paymentMethod}</span>
                  <span className={`ml-2 text-xs ${order.paymentStatus === "paid" ? "text-green-600" : "text-yellow-600"}`}>
                    {order.paymentStatus}
                  </span>
                </td>
                <td className="p-3 text-right font-medium">Rs. {Number(order.total).toLocaleString()}</td>
                <td className="p-3 text-center">
                  <select
                    value={order.status}
                    onChange={(e) => updateStatus(order.id, e.target.value)}
                    className={`px-2 py-0.5 text-xs rounded-full border-0 cursor-pointer ${statusColors[order.status] || "bg-gray-100 text-gray-600"}`}
                  >
                    {["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="p-3 text-right text-gray-500 text-xs">
                  {new Date(order.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">No orders found.</div>
        )}
      </div>
    </div>
  );
}
