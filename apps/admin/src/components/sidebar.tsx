"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  LayoutDashboard, Package, ShoppingCart, Image, Settings,
  Navigation, Megaphone, PanelsTopLeft, SlidersHorizontal,
  CreditCard, Truck, Tags, Users, Shield, Clock,
  FolderOpen, Cpu, FileText, HelpCircle, UserCircle, LogOut,
  BarChart3, DollarSign, Bell,
} from "lucide-react";

interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
}

const sections = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Notifications", href: "/notifications", icon: Bell },
    ],
  },
  {
    label: "Site & Branding",
    items: [
      { label: "Site Settings", href: "/site-settings", icon: Settings },
      { label: "Navigation", href: "/navigation", icon: Navigation },
      { label: "Announcements", href: "/announcements", icon: Megaphone },
    ],
  },
  {
    label: "Pages & Layout",
    items: [
      { label: "Homepage Builder", href: "/homepage", icon: PanelsTopLeft },
      { label: "Carousel", href: "/carousel", icon: SlidersHorizontal },
      { label: "Collections", href: "/collections", icon: FolderOpen },
      { label: "Policy Pages", href: "/pages", icon: FileText },
      { label: "FAQs", href: "/faqs", icon: HelpCircle },
    ],
  },
  {
    label: "Catalog",
    items: [
      { label: "Products", href: "/products", icon: Package },
      { label: "Designers", href: "/designers", icon: UserCircle },
    ],
  },
  {
    label: "Commerce",
    items: [
      { label: "Orders", href: "/orders", icon: ShoppingCart },
      { label: "Payment Methods", href: "/payment-methods", icon: CreditCard },
      { label: "Shipping", href: "/shipping", icon: Truck },
      { label: "Promotions", href: "/promotions", icon: Tags },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Finance", href: "/finance", icon: DollarSign },
      { label: "Analytics", href: "/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "AI Features",
    items: [
      { label: "AI Settings", href: "/ai-settings", icon: Cpu },
    ],
  },
  {
    label: "Users & Access",
    items: [
      { label: "Customers", href: "/customers", icon: Users },
      { label: "Admin Roles", href: "/admin-roles", icon: Shield },
      { label: "Activity Log", href: "/activity-log", icon: Clock },
    ],
  },
  {
    label: "Media",
    items: [
      { label: "Media Library", href: "/media", icon: Image },
    ],
  },
];

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function Sidebar({ admin, onLogout }: { admin: Admin; onLogout: () => void }) {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("varkaya_token");
    if (!token) return;
    const fetchCount = () =>
      fetch(`${API}/api/admin/notifications?limit=1`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((d) => setUnreadCount(d.unreadCount || 0))
        .catch(() => {});
    fetchCount();
    const id = setInterval(fetchCount, 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <aside className="w-64 bg-varkaya-dark text-white/80 h-screen overflow-y-auto flex flex-col flex-shrink-0 sticky top-0">
      <div className="p-6 border-b border-white/10">
        <Link href="/" className="font-heading text-xl tracking-[0.14em] text-varkaya-cream font-semibold">
          VARKAYA
        </Link>
        <div className="text-[10px] tracking-[0.2em] uppercase text-white/40 mt-1">Content Management</div>
      </div>
      <nav className="flex-1 py-4 space-y-5">
        {sections.map((section) => (
          <div key={section.label}>
            <div className="px-6 mb-1.5 text-[10px] font-medium tracking-[0.12em] uppercase text-white/30">
              {section.label}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href.split("#")[0]));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex items-center gap-3 px-6 py-2 text-[13px] transition-colors",
                    active
                      ? "text-varkaya-cream bg-white/10 border-r-2 border-varkaya-primary"
                      : "hover:text-varkaya-cream hover:bg-white/5"
                  )}
                >
                  <Icon size={16} strokeWidth={1.5} />
                  {item.label}
                  {item.label === "Notifications" && unreadCount > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-varkaya-cream font-medium">{admin.name}</div>
            <div className="text-[10px] text-white/40 tracking-wider uppercase">{admin.role.replace("_", " ")}</div>
          </div>
          <button
            onClick={onLogout}
            className="p-2 text-white/40 hover:text-white/80 transition-colors"
            title="Sign out"
          >
            <LogOut size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </aside>
  );
}
