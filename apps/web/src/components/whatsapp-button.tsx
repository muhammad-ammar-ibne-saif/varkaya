"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";

/** Opens WhatsApp with a message that already says what it is about. */
export function WhatsAppButton({ url }: { url: string }) {
  const pathname = usePathname();
  if (pathname.startsWith("/checkout")) return null;

  function open() {
    const about = pathname.startsWith("/products/") ? `I have a question about ${document.querySelector("h1")?.textContent ?? "a product"}: ${location.origin}${pathname}`
      : pathname === "/custom-tailoring" ? "I would like help with my measurements for a custom piece."
      : pathname === "/size-guide" ? "I would like help with choosing my size."
      : pathname === "/track-order" || pathname === "/account" ? "I would like to ask about my order."
      : "I have a question.";
    window.open(`${url}?text=${encodeURIComponent(`Hello Varkaya! ${about}`)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <button onClick={open} aria-label="Ask us on WhatsApp" title="Ask us on WhatsApp" className={`fixed ${pathname.startsWith("/products/") ? "bottom-24 lg:bottom-6" : "bottom-4 sm:bottom-6"} right-4 sm:right-6 z-40 w-12 h-12 rounded-full bg-varkaya-dark text-varkaya-cream border border-white/40 shadow-lg flex items-center justify-center hover:opacity-85`}>
      <MessageCircle size={21} strokeWidth={1.5} />
    </button>
  );
}
