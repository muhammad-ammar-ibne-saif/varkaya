"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Sidebar } from "@/components/sidebar";
import { Button, IconButton } from "@/components/ui";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { admin, loading, error, logout } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  if (pathname === "/login") return <>{children}</>;
  if (!admin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center text-sm text-gray-600">
        <div className="font-heading text-2xl font-semibold tracking-[0.14em] text-varkaya-primary">VARKAYA</div>
        {error ? <><p role="alert">{error}</p><Button onClick={() => window.location.reload()}>Try again</Button></> : <p>{loading ? "Loading…" : "Taking you to the sign-in page…"}</p>}
      </div>
    );
  }

  return (
    <div className="lg:flex min-h-screen">
      <header className="lg:hidden sticky top-0 z-30 bg-varkaya-dark text-varkaya-cream flex items-center gap-2 px-2 py-2">
        <IconButton label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="!text-varkaya-cream hover:!bg-white/10"><Menu size={22} /></IconButton>
        <span className="font-heading text-lg tracking-[0.14em] font-semibold">VARKAYA</span>
      </header>
      {menuOpen && <div aria-hidden="true" onClick={() => setMenuOpen(false)} className="lg:hidden fixed inset-0 z-40 bg-black/50" />}
      <Sidebar admin={admin} open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={logout} />
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
