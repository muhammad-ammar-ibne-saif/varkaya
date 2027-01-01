"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/auth-context";
import type { MenuGroup } from "./mega-menu";

/** The menu of phones and tablets. It fills the screen with large links. */
export function MobileMenu({ items }: { items: { label: string; href: string; groups: MenuGroup[] }[] }) {
  const [open, setOpen] = useState(false);
  const { customer, logout } = useAuth();
  const closeButton = useRef<HTMLButtonElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const opener = openButton.current;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    closeButton.current?.focus();
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); opener?.focus(); };
  }, [open]);

  const more = [
    { href: customer ? "/account" : "/login", label: customer ? "Account" : "Sign in" },
    { href: "/track-order", label: "Track an order" },
    { href: "/custom-tailoring", label: "Made to measure" },
    { href: "/size-guide", label: "Size guide" },
    { href: "/contact", label: "Contact" },
    { href: "/faqs", label: "Help" },
  ];

  return (
    <div className="lg:hidden">
      <button ref={openButton} onClick={() => setOpen(true)} className="w-11 h-11 -ml-2.5 flex items-center justify-center" aria-label="Open the menu" aria-expanded={open}><Menu size={24} strokeWidth={1.5} /></button>
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[90] bg-varkaya-primary text-white overflow-y-auto px-5 sm:px-8 pt-2 pb-10">
          <div className="flex justify-end"><button ref={closeButton} onClick={close} aria-label="Close the menu" className="w-11 h-11 -mr-2.5 flex items-center justify-center"><X size={24} strokeWidth={1.5} /></button></div>
          <nav aria-label="Main">
            {items.map((item) => (
              <div key={item.label + item.href}>
                <Link href={item.href} onClick={close} className="block py-1.5 text-5xl font-medium leading-[1.05] tracking-[-0.05em]">{item.label}</Link>
                {item.groups.some((g) => g.items.length) && (
                  <ul className="flex flex-wrap gap-x-5 pb-2 text-lg text-white/85">
                    {item.groups.flatMap((g) => g.items).map((link) => <li key={link.label + link.href}><Link href={link.href} onClick={close} className="inline-block py-2">{link.label}</Link></li>)}
                  </ul>
                )}
              </div>
            ))}
            <ul className="grid grid-cols-2 mt-8 text-lg">
              {more.map((link) => <li key={link.label}><Link href={link.href} onClick={close} className="block py-2.5">{link.label}</Link></li>)}
              {customer && <li><button onClick={() => { logout(); close(); }} className="py-2.5">Sign out</button></li>}
            </ul>
          </nav>
        </div>, document.body)}
    </div>
  );
}
