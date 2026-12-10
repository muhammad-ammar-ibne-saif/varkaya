"use client";

export const dynamic = "force-dynamic";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  items: { id: string; name: string; quantity: number; price: number; product: { images: { url: string }[] } }[];
}

export default function AccountPage() {
  const { customer, token, logout, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<"orders" | "profile">("orders");
  const [profileForm, setProfileForm] = useState({ name: "", phone: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!loading && !customer) {
      router.push("/login");
    }
  }, [customer, loading, router]);

  useEffect(() => {
    if (token) {
      fetch(`${API_URL}/api/checkout/my-orders`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((data) => setOrders(data))
        .catch(() => {});
    }
  }, [token]);

  useEffect(() => {
    if (customer) {
      setProfileForm({ name: customer.name, phone: customer.phone || "" });
    }
  }, [customer]);

  async function saveProfile() {
    setSaving(true);
    await fetch(`${API_URL}/api/customer/me`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(profileForm),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (loading || !customer) return <div className="max-w-7xl mx-auto px-8 py-24 text-center text-sm text-gray-400">Loading...</div>;

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-50 text-yellow-700",
    confirmed: "bg-blue-50 text-blue-700",
    processing: "bg-indigo-50 text-indigo-700",
    shipped: "bg-purple-50 text-purple-700",
    delivered: "bg-green-50 text-green-700",
    cancelled: "bg-red-50 text-red-700",
  };

  return (
    <div className="max-w-4xl mx-auto px-8 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">My Account</h1>
          <p className="text-sm text-varkaya-text-light mt-1">Welcome back, {customer.name}</p>
        </div>
        <button onClick={logout} className="text-xs text-red-500 hover:text-red-700">Sign Out</button>
      </div>

      <div className="flex gap-1 mb-8 border-b border-gray-100">
        {(["orders", "profile"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-xs font-medium tracking-wider uppercase -mb-px ${
              tab === t ? "border-b-2 border-varkaya-primary text-varkaya-primary" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {t === "orders" ? "Order History" : "Profile"}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div>
          {orders.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-sm text-gray-400 mb-4">No orders yet</p>
              <Link href="/products" className="text-sm text-varkaya-primary hover:underline">Start shopping</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="border border-gray-100 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-mono text-sm font-semibold text-varkaya-dark">{order.orderNumber}</span>
                      <span className="text-xs text-gray-400 ml-3">{new Date(order.createdAt).toLocaleDateString("en-PK", { year: "numeric", month: "long", day: "numeric" })}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-full ${statusColors[order.status] || "bg-gray-100 text-gray-500"}`}>
                        {order.status}
                      </span>
                      <span className="text-sm font-semibold">Rs. {Number(order.total).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    {order.items.slice(0, 4).map((item) => (
                      <div key={item.id} className="w-12 h-14 bg-gray-100 overflow-hidden flex-shrink-0">
                        {item.product?.images?.[0] && <img src={item.product.images[0].url} alt={item.name} className="w-full h-full object-cover" />}
                      </div>
                    ))}
                    <div className="flex items-center text-xs text-gray-400">
                      {order.items.length} item{order.items.length > 1 ? "s" : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "profile" && (
        <div className="max-w-md space-y-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Email</label>
            <input type="email" value={customer.email} disabled className="w-full px-4 py-3 border border-gray-200 text-sm bg-gray-50 text-gray-500" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Full Name</label>
            <input type="text" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Phone</label>
            <input type="tel" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="03XX-XXXXXXX" />
          </div>
          <button
            onClick={saveProfile}
            disabled={saving}
            className={`px-6 py-3 text-xs tracking-[0.1em] uppercase font-semibold transition-all ${
              saved ? "bg-varkaya-green text-white" : "bg-varkaya-primary text-varkaya-cream hover:opacity-90"
            } disabled:opacity-50`}
          >
            {saved ? "Saved!" : saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      )}
    </div>
  );
}
