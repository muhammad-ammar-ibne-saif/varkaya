"use client";

import { clsx } from "clsx";
import {
  BarChart3, Bell, Boxes, Clock, Cpu, CreditCard, DollarSign, ExternalLink, FileText, FolderOpen, HelpCircle, Image, LayoutDashboard, LogOut, Mail,
  Megaphone, Navigation, Package, PanelsTopLeft, Settings, Shapes, Shield, ShoppingCart, SlidersHorizontal, Tags, Truck, Users, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Admin } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { api } from "@/lib/api";
import { storeUrl } from "@/lib/format";

// An editor works on products, orders and pages. The API refuses the rest, so the menu leaves it out.
const NOT_FOR_EDITORS = new Set(["/finance", "/customers", "/promotions", "/subscribers", "/site-settings", "/payment-methods", "/shipping", "/ai-settings", "/activity-log"]);

const SECTIONS = [
  { label: "Overview", items: [
    { label: "Dashboard", href: "/", icon: LayoutDashboard },
    { label: "Notifications", href: "/notifications", icon: Bell },
    { label: "Analytics", href: "/analytics", icon: BarChart3 },
    { label: "Finance", href: "/finance", icon: DollarSign },
  ] },
  { label: "Sales", items: [
    { label: "Orders", href: "/orders", icon: ShoppingCart },
    { label: "Customers", href: "/customers", icon: Users },
    { label: "Promotions", href: "/promotions", icon: Tags },
    { label: "Newsletter", href: "/subscribers", icon: Mail },
  ] },
  { label: "Catalog", items: [
    { label: "Products", href: "/products", icon: Package },
    { label: "Inventory", href: "/inventory", icon: Boxes },
    { label: "Categories", href: "/categories", icon: Shapes },
    { label: "Collections", href: "/collections", icon: FolderOpen },
    { label: "Media library", href: "/media", icon: Image },
  ] },
  { label: "Website", items: [
    { label: "Homepage", href: "/homepage", icon: PanelsTopLeft },
    { label: "Hero slides", href: "/carousel", icon: SlidersHorizontal },
    { label: "Menus", href: "/navigation", icon: Navigation },
    { label: "Announcement bar", href: "/announcements", icon: Megaphone },
    { label: "Pages", href: "/pages", icon: FileText },
    { label: "FAQs", href: "/faqs", icon: HelpCircle },
  ] },
  { label: "Settings", items: [
    { label: "Site settings", href: "/site-settings", icon: Settings },
    { label: "Payment methods", href: "/payment-methods", icon: CreditCard },
    { label: "Delivery", href: "/shipping", icon: Truck },
    { label: "AI features", href: "/ai-settings", icon: Cpu },
    { label: "Team and password", href: "/admin-roles", icon: Shield },
    { label: "Activity log", href: "/activity-log", icon: Clock },
  ] },
];

export const NOTIFICATIONS_CHANGED_EVENT = "varkaya:notifications-changed";

export function Sidebar({ admin, open, onClose, onLogout }: { admin: Admin; open: boolean; onClose: () => void; onLogout: () => void }) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const load = () => {
      if (!document.hidden) api<{ unreadCount: number }>("/api/admin/notifications?limit=1").then((d) => setUnread(d.unreadCount)).catch(() => {});
    };
    load();
    const id = setInterval(load, 30_000);
    document.addEventListener("visibilitychange", load);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, load);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, load);
    };
  }, []);

  return (
    <aside className={clsx("fixed inset-y-0 left-0 z-50 w-64 bg-varkaya-dark text-white/80 flex flex-col transition-transform lg:sticky lg:top-0 lg:h-screen lg:flex-shrink-0 lg:translate-x-0 lg:visible", open ? "translate-x-0" : "-translate-x-full invisible")}>
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <Link href="/"><Logo light className="h-6" /></Link>
        <button type="button" onClick={onClose} aria-label="Close menu" className="lg:hidden p-2"><X size={18} /></button>
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto py-4 space-y-5">
        <a href={storeUrl()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-5 py-2 text-[13px] hover:text-varkaya-cream hover:bg-white/5"><ExternalLink size={16} strokeWidth={1.5} />Open the shop</a>
        {SECTIONS.map((section) => (
          <div key={section.label}>
            <div className="px-5 mb-1.5 text-xs text-white/60">{section.label}</div>
            {section.items.filter((i) => admin.role !== "editor" || !NOT_FOR_EDITORS.has(i.href)).map(({ label, href, icon: Icon }) => {
              const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined} className={clsx("flex items-center gap-3 px-5 py-2 text-[13px]", active ? "text-varkaya-cream bg-white/10" : "hover:text-varkaya-cream hover:bg-white/5")}>
                  <Icon size={16} strokeWidth={1.5} />{label}
                  {href === "/notifications" && unread > 0 && <span className="ml-auto bg-red-600 text-white text-xs px-1.5 rounded-full min-w-5 text-center">{unread > 99 ? "99+" : unread}<span className="sr-only"> unread</span></span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="p-4 border-t border-white/10 flex items-center justify-between gap-2">
        <div className="min-w-0"><div className="text-sm text-varkaya-cream truncate">{admin.name}</div><div className="text-xs text-white/60 capitalize">{admin.role.replace("_", " ")}</div></div>
        <button type="button" onClick={onLogout} aria-label="Sign out" title="Sign out" className="p-2 text-white/70 hover:text-white"><LogOut size={18} strokeWidth={1.5} /></button>
      </div>
    </aside>
  );
}
