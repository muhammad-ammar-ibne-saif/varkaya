"use client";

import { Heart, Menu, Package, Ruler, Search, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { ReactNode, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Drawer } from "./drawer";
import type { MenuGroup } from "./mega-menu";

export function MobileMenu({ items, logo }: { items: { label: string; href: string; groups: MenuGroup[] }[]; logo: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { customer, logout } = useAuth();
  const close = () => setOpen(false);

  const shortcuts = [
    { href: "/search", label: "Search", icon: Search },
    { href: customer ? "/account" : "/login", label: customer ? "My account" : "Sign in", icon: User },
    { href: "/wishlist", label: "Wishlist", icon: Heart },
    { href: "/cart", label: "Bag", icon: ShoppingBag },
    { href: "/track-order", label: "Track order", icon: Package },
    { href: "/size-guide", label: "Size guide", icon: Ruler },
  ];

  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen(true)} className="p-2 -ml-2 text-varkaya-dark" aria-label="Menu" aria-expanded={open}><Menu size={22} strokeWidth={1.5} /></button>
      <Drawer open={open} onClose={close} side="left" title={<Link href="/" onClick={close} className="block">{logo}</Link>}>
        <nav className="flex-1 overflow-y-auto py-3" aria-label="Main">
          {items.map((item) => (
            <div key={item.label + item.href}>
              <Link href={item.href} onClick={close} className="block px-6 py-3 text-sm tracking-wider uppercase text-varkaya-text hover:bg-gray-50 hover:text-varkaya-primary">{item.label}</Link>
              {item.groups.map((group) => (
                <details key={group.title} className="pl-6 pr-4">
                  <summary className="py-2.5 pl-3 text-sm text-varkaya-text-light cursor-pointer">{group.title || "More"}</summary>
                  <ul className="pl-6 pb-2">
                    {group.href && <li><Link href={group.href} onClick={close} className="block py-2 text-sm text-varkaya-text hover:text-varkaya-primary">All {group.title.toLowerCase()}</Link></li>}
                    {group.items.map((link) => <li key={link.label + link.href}><Link href={link.href} onClick={close} className="block py-2 text-sm text-varkaya-text hover:text-varkaya-primary">{link.label}</Link></li>)}
                  </ul>
                </details>
              ))}
            </div>
          ))}
          <div className="border-t border-gray-100 mt-3 pt-3">
            {shortcuts.map(({ href, label, icon: Icon }) => (
              <Link key={label} href={href} onClick={close} className="flex items-center gap-3 px-6 py-3 text-sm text-varkaya-text hover:bg-gray-50"><Icon size={17} strokeWidth={1.5} />{label}</Link>
            ))}
          </div>
        </nav>
        {customer && (
          <div className="border-t border-gray-100 px-6 py-3">
            <button onClick={() => { logout(); close(); }} className="text-sm text-red-600 hover:underline py-2">Sign out</button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
