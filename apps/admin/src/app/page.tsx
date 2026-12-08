"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ShoppingCart, DollarSign, Clock, TrendingUp } from "lucide-react";

interface Stats {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  todayOrders: number;
}

const kpiCards = [
  { key: "totalRevenue" as const, label: "Total Revenue", icon: DollarSign, format: (v: number) => `Rs. ${v.toLocaleString()}`, color: "bg-varkaya-primary" },
  { key: "totalOrders" as const, label: "Total Orders", icon: ShoppingCart, format: (v: number) => v.toLocaleString(), color: "bg-varkaya-green" },
  { key: "pendingOrders" as const, label: "Pending Orders", icon: Clock, format: (v: number) => v.toString(), color: "bg-varkaya-gold" },
  { key: "todayOrders" as const, label: "Today's Orders", icon: TrendingUp, format: (v: number) => v.toString(), color: "bg-blue-600" },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api<Stats>("/api/admin/orders/stats").then(setStats).catch(() => {});
  }, []);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Welcome to Varkaya CMS. Manage your entire storefront from here.</p>
      </div>

      <div className="grid grid-cols-4 gap-5 mb-8">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.key} className="bg-white rounded-lg border border-gray-100 p-5 flex items-start gap-4">
              <div className={`${card.color} w-10 h-10 rounded-lg flex items-center justify-center`}>
                <Icon size={20} className="text-white" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">{card.label}</div>
                <div className="text-2xl font-semibold text-varkaya-dark mt-0.5">
                  {stats ? card.format(stats[card.key]) : "—"}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-5">
        <QuickAction title="Site Identity" desc="Logo, brand name, colors" href="/site-settings" />
        <QuickAction title="Homepage Builder" desc="Reorder and toggle sections" href="/homepage" />
        <QuickAction title="Hero Carousel" desc="Manage homepage slides" href="/carousel" />
        <QuickAction title="Products" desc="Add and edit products" href="/products" />
        <QuickAction title="Orders" desc="View and manage orders" href="/orders" />
        <QuickAction title="Navigation" desc="Header, footer, mobile links" href="/navigation" />
        <QuickAction title="Collections" desc="Curate fashion collections" href="/collections" />
        <QuickAction title="Payment Methods" desc="JazzCash, EasyPaisa, COD" href="/payment-methods" />
        <QuickAction title="AI Settings" desc="Try-On, Style Match config" href="/ai-settings" />
        <QuickAction title="Analytics" desc="Revenue, customers, top products" href="/analytics" />
        <QuickAction title="Inventory" desc="Stock levels, low-stock alerts" href="/inventory" />
        <QuickAction title="Media Library" desc="Images, uploads, folders" href="/media" />
      </div>
    </div>
  );
}

function QuickAction({ title, desc, href }: { title: string; desc: string; href: string }) {
  return (
    <a
      href={href}
      className="bg-white rounded-lg border border-gray-100 p-5 hover:border-varkaya-primary/30 hover:shadow-sm transition-all group"
    >
      <div className="text-sm font-medium text-varkaya-dark group-hover:text-varkaya-primary transition-colors">{title}</div>
      <div className="text-xs text-gray-400 mt-1">{desc}</div>
    </a>
  );
}
