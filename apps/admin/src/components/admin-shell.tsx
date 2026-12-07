"use client";

import { useAuth } from "@/components/auth-provider";
import { Sidebar } from "@/components/sidebar";
import { usePathname } from "next/navigation";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { admin, loading, logout } = useAuth();
  const pathname = usePathname();

  if (pathname === "/login") {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="font-heading text-2xl font-semibold tracking-[0.14em] text-[#7B2332] mb-3">
            VARKAYA
          </div>
          <div className="text-sm text-gray-400">Loading...</div>
        </div>
      </div>
    );
  }

  if (!admin) {
    return null;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar admin={admin} onLogout={logout} />
      <main className="flex-1 overflow-x-hidden">{children}</main>
    </div>
  );
}
