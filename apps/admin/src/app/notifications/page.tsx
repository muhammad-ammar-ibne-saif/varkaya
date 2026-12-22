"use client";

import { AlertTriangle, Bell, Check, CheckCheck, DollarSign, MessageCircle, Package, ShoppingCart, Trash2, TrendingUp, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { NOTIFICATIONS_CHANGED_EVENT } from "@/components/sidebar";
import { useAction } from "@/components/toast";
import { Button, Empty, IconButton, Load, Page, Pager, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDateTime, plural } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

interface Notification { id: string; type: string; title: string; message: string; read: boolean; createdAt: string }

const TYPES = [
  { value: "order", label: "Orders", icon: ShoppingCart }, { value: "payment", label: "Payments", icon: DollarSign }, { value: "stock", label: "Stock", icon: Package },
  { value: "customer", label: "Customers", icon: Users }, { value: "finance", label: "Finance", icon: TrendingUp }, { value: "alert", label: "Alerts", icon: AlertTriangle }, { value: "social", label: "Social media", icon: MessageCircle },
];

export default function NotificationsPage() {
  const { busy, run } = useAction();
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const state = useLoad<{ notifications: Notification[]; unreadCount: number; pages: number }>(`/api/admin/notifications?${new URLSearchParams({ page: String(page), limit: "20", ...(type && { type }) })}`);
  const { reload } = state;

  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) void reload(); }, 30_000);
    return () => clearInterval(id);
  }, [reload]);

  async function change(action: () => Promise<unknown>, done?: string) {
    await run(action, done);
    await reload();
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
  }

  return (
    <Page title="Notifications" subtitle={state.data && (state.data.unreadCount ? `${plural(state.data.unreadCount, "unread notification")}` : "You have read everything.")} actions={!!state.data?.unreadCount && <Button variant="secondary" disabled={busy} onClick={() => change(() => api("/api/admin/notifications/read-all", { method: "PUT" }), "All marked as read")}><CheckCheck size={16} />Mark all as read</Button>}>
      <Tabs value={type} onChange={(t) => { setType(t); setPage(1); }} options={[{ value: "", label: "All" }, ...TYPES]} />
      <Load state={state}>
        {({ notifications, pages }) => (
          <>
            {notifications.length === 0 && <Empty>No notifications.</Empty>}
            <ul className="space-y-2">
              {notifications.map((n) => {
                const Icon = TYPES.find((t) => t.value === n.type)?.icon ?? Bell;
                return (
                  <li key={n.id} className={`rounded-lg border p-4 flex gap-3 ${n.read ? "bg-white border-gray-200" : "bg-varkaya-cream border-varkaya-gold"}`}>
                    <Icon size={18} className="text-varkaya-primary flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0 text-sm">
                      <h2 className="font-medium break-words">{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</h2>
                      <p className="text-gray-700 whitespace-pre-line break-words">{n.message}</p>
                      <p className="text-xs text-gray-600 mt-1">{formatDateTime(n.createdAt)}</p>
                    </div>
                    <div className="flex items-start">
                      {!n.read && <IconButton label={`Mark as read: ${n.title}`} disabled={busy} onClick={() => change(() => api(`/api/admin/notifications/${n.id}/read`, { method: "PUT" }))}><Check size={16} /></IconButton>}
                      <IconButton label={`Delete: ${n.title}`} disabled={busy} onClick={() => change(() => api(`/api/admin/notifications/${n.id}`, { method: "DELETE" }))}><Trash2 size={16} /></IconButton>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pager page={page} pages={pages} onChange={setPage} />
          </>
        )}
      </Load>
    </Page>
  );
}
