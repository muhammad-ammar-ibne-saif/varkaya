"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Bell, Check, CheckCheck, Trash2, ShoppingCart, AlertTriangle,
  TrendingUp, Users, Package, DollarSign, MessageCircle, Filter,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  read: boolean;
  createdAt: string;
}

const typeConfig: Record<string, { icon: typeof Bell; color: string; bg: string }> = {
  order: { icon: ShoppingCart, color: "text-blue-600", bg: "bg-blue-50" },
  payment: { icon: DollarSign, color: "text-green-600", bg: "bg-green-50" },
  stock: { icon: Package, color: "text-orange-600", bg: "bg-orange-50" },
  customer: { icon: Users, color: "text-purple-600", bg: "bg-purple-50" },
  finance: { icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50" },
  alert: { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50" },
  social: { icon: MessageCircle, color: "text-pink-600", bg: "bg-pink-50" },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [filterType, setFilterType] = useState("");
  const [filterRead, setFilterRead] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("varkaya_token");
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (filterType) params.set("type", filterType);
      if (filterRead) params.set("read", filterRead);

      const res = await fetch(`${API}/api/admin/notifications?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch {
      console.error("Failed to fetch notifications");
    } finally {
      setLoading(false);
    }
  }, [page, filterType, filterRead]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  useEffect(() => {
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markRead = async (id: string) => {
    const token = localStorage.getItem("varkaya_token");
    await fetch(`${API}/api/admin/notifications/${id}/read`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchNotifications();
  };

  const markAllRead = async () => {
    const token = localStorage.getItem("varkaya_token");
    await fetch(`${API}/api/admin/notifications/read-all`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchNotifications();
  };

  const deleteNotification = async (id: string) => {
    const token = localStorage.getItem("varkaya_token");
    await fetch(`${API}/api/admin/notifications/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchNotifications();
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  const types = ["order", "payment", "stock", "customer", "finance", "alert", "social"];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Bell className="w-6 h-6" />
          <h1 className="text-2xl font-bold">Notifications</h1>
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition">
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Filter className="w-4 h-4" /> Filter:
        </div>
        <select value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }} className="text-sm border rounded-lg px-3 py-1.5">
          <option value="">All types</option>
          {types.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
        </select>
        <select value={filterRead} onChange={(e) => { setFilterRead(e.target.value); setPage(1); }} className="text-sm border rounded-lg px-3 py-1.5">
          <option value="">All</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </select>
        <span className="text-sm text-gray-400 ml-auto">{total} notification{total !== 1 ? "s" : ""}</span>
      </div>

      {/* Notification List */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No notifications</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const cfg = typeConfig[n.type] || { icon: Bell, color: "text-gray-600", bg: "bg-gray-50" };
            const Icon = cfg.icon;
            return (
              <div key={n.id} className={`flex items-start gap-4 p-4 rounded-xl border transition hover:shadow-sm ${n.read ? "bg-white border-gray-100" : "bg-blue-50/30 border-blue-100"}`}>
                <div className={`p-2 rounded-lg ${cfg.bg} shrink-0`}>
                  <Icon className={`w-5 h-5 ${cfg.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={`font-medium ${n.read ? "text-gray-700" : "text-gray-900"}`}>{n.title}</p>
                      <p className="text-sm text-gray-500 mt-0.5">{n.message}</p>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">{timeAgo(n.createdAt)}</span>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  {!n.read && (
                    <button onClick={() => markRead(n.id)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Mark as read">
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => deleteNotification(n.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 text-sm border rounded-lg disabled:opacity-30 hover:bg-gray-50">Prev</button>
          <span className="px-3 py-1 text-sm text-gray-500">Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3 py-1 text-sm border rounded-lg disabled:opacity-30 hover:bg-gray-50">Next</button>
        </div>
      )}
    </div>
  );
}
