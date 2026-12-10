"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

interface NavItem {
  id: string;
  label: string;
  href: string;
}

function MenuPanel({ open, onClose, navItems, brandName }: { open: boolean; onClose: () => void; navItems: NavItem[]; brandName: string }) {
  const { customer, logout } = useAuth();

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/40 z-[80] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
      />

      <div
        className={`fixed top-0 left-0 h-full w-[300px] max-w-[85vw] bg-white z-[90] shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <span className="font-heading text-xl font-semibold tracking-[0.14em] text-varkaya-primary">{brandName}</span>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          {navItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={onClose}
              className="block px-6 py-3.5 text-sm tracking-wider uppercase text-varkaya-text hover:bg-gray-50 hover:text-varkaya-primary transition-colors"
            >
              {item.label}
            </Link>
          ))}
          <div className="border-t border-gray-100 mt-4 pt-4">
            <Link href="/search" onClick={onClose} className="flex items-center gap-3 px-6 py-3 text-sm text-varkaya-text hover:bg-gray-50">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/></svg>
              Search
            </Link>
            <Link href={customer ? "/account" : "/login"} onClick={onClose} className="flex items-center gap-3 px-6 py-3 text-sm text-varkaya-text hover:bg-gray-50">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              {customer ? "My Account" : "Sign In"}
            </Link>
            <Link href="/wishlist" onClick={onClose} className="flex items-center gap-3 px-6 py-3 text-sm text-varkaya-text hover:bg-gray-50">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              Wishlist
            </Link>
            <Link href="/cart" onClick={onClose} className="flex items-center gap-3 px-6 py-3 text-sm text-varkaya-text hover:bg-gray-50">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
              Cart
            </Link>
          </div>
        </nav>

        {customer && (
          <div className="border-t border-gray-100 px-6 py-4">
            <button onClick={() => { logout(); onClose(); }} className="text-xs text-red-500 hover:text-red-700">
              Sign Out
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export function MobileMenu({ navItems, brandName }: { navItems: NavItem[]; brandName: string }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        onClick={() => setOpen(!open)}
        className="p-1 text-varkaya-dark"
        aria-label="Menu"
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
        )}
      </button>

      {mounted && createPortal(
        <MenuPanel open={open} onClose={() => setOpen(false)} navItems={navItems} brandName={brandName} />,
        document.body
      )}
    </div>
  );
}
